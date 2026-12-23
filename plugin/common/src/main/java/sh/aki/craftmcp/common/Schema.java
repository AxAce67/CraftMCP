package sh.aki.craftmcp.common;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;

import java.math.BigDecimal;
import java.util.Map;

/** A small builder for the JSON Schemas of tool arguments. */
public final class Schema {

    private final JsonObject properties = new JsonObject();
    private final JsonArray required = new JsonArray();

    public static Schema object() {
        return new Schema();
    }

    public Schema string(String name, String description, boolean isRequired) {
        return add(name, "string", description, isRequired);
    }

    /** An optional string argument that only some platforms have. */
    public Schema stringIf(boolean present, String name, String description) {
        return present ? add(name, "string", description, false) : this;
    }

    public Schema integer(String name, String description, boolean isRequired) {
        return add(name, "integer", description, isRequired);
    }

    public Schema bool(String name, String description, boolean isRequired) {
        return add(name, "boolean", description, isRequired);
    }

    private Schema add(String name, String type, String description, boolean isRequired) {
        JsonObject p = new JsonObject();
        p.addProperty("type", type);
        p.addProperty("description", description);
        properties.add(name, p);
        if (isRequired) {
            required.add(name);
        }
        return this;
    }

    public JsonObject build() {
        JsonObject o = new JsonObject();
        o.addProperty("type", "object");
        o.add("properties", properties.deepCopy());
        if (!required.isEmpty()) {
            o.add("required", required.deepCopy());
        }
        o.addProperty("additionalProperties", false);
        return o;
    }

    /**
     * The arguments as the schema wants them. One the tool does not have is refused rather than ignored: whoever
     * approves the call would see it and could take it for something the call does. So is a number that is not one,
     * which would otherwise count as left out. Ones given as null are left out.
     *
     * @throws IllegalArgumentException if they do not fit
     */
    public static JsonObject checked(JsonObject schema, JsonObject args) {
        JsonObject known = schema.has("properties") ? schema.getAsJsonObject("properties") : new JsonObject();
        JsonObject out = new JsonObject();
        for (Map.Entry<String, JsonElement> e : args.entrySet()) {
            String name = e.getKey();
            JsonElement value = e.getValue();
            if (!known.has(name)) {
                throw new IllegalArgumentException("there is no argument " + name + (known.isEmpty() ? ""
                        : "; this tool takes " + String.join(", ", known.keySet())));
            }
            if (value.isJsonNull()) {
                continue;
            }
            String type = known.getAsJsonObject(name).get("type").getAsString();
            if (!value.isJsonPrimitive()) {
                throw new IllegalArgumentException(name + " must be a " + type);
            }
            String text = value.getAsString().strip();
            switch (type) {
                case "integer" -> {
                    try {
                        out.addProperty(name, new BigDecimal(text).intValueExact());
                    } catch (ArithmeticException | NumberFormatException x) {
                        throw new IllegalArgumentException(name + " must be a whole number");
                    }
                }
                case "boolean" -> {
                    if (!text.equalsIgnoreCase("true") && !text.equalsIgnoreCase("false")) {
                        throw new IllegalArgumentException(name + " must be true or false");
                    }
                    out.addProperty(name, Boolean.parseBoolean(text));
                }
                default -> out.add(name, value);
            }
        }
        return out;
    }

    public static String string(JsonObject args, String name, String fallback) {
        return args.has(name) && args.get(name).isJsonPrimitive() ? args.get(name).getAsString() : fallback;
    }

    public static int integer(JsonObject args, String name, int fallback) {
        try {
            return args.has(name) && args.get(name).isJsonPrimitive() ? args.get(name).getAsInt() : fallback;
        } catch (NumberFormatException e) {
            return fallback;
        }
    }
}
