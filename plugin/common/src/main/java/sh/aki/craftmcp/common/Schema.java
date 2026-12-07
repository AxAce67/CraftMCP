package sh.aki.craftmcp.common;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;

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
