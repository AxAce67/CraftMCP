package sh.aki.craftmcp.common;

import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import javax.xml.parsers.DocumentBuilderFactory;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.RandomAccessFile;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;

/**
 * A small client for S3-compatible storage (AWS S3, Cloudflare R2, Backblaze B2, Wasabi, MinIO, ...): put, list,
 * get and delete objects, signed with AWS Signature Version 4. Files over {@link #PART} bytes are sent in parts.
 */
public final class ObjectStore {

    /** Part size for multipart uploads; S3 allows at most 10,000 parts, so up to about 640 GB. */
    static final long PART = 64L * 1024 * 1024;
    private static final DateTimeFormatter AMZ = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'").withZone(ZoneOffset.UTC);
    private static final String UNSIGNED = "UNSIGNED-PAYLOAD";

    /** Where and how to store; {@code prefix} is put before every key, e.g. "survival/". */
    public record Config(String endpoint, String region, String bucket, String accessKey, String secretKey,
                         String prefix, boolean pathStyle) {

        public boolean usable() {
            return !endpoint.isBlank() && !bucket.isBlank() && !accessKey.isBlank() && !secretKey.isBlank();
        }

        /** Where things go, for people: s3://bucket/prefix. */
        public String where() {
            return "s3://" + bucket + "/" + prefix;
        }
    }

    public record Item(String key, long size, Instant modified) {
    }

    private final Config config;
    private final HttpClient http;
    private final URI base;

    public ObjectStore(Config config) {
        this.config = config;
        String e = config.endpoint().strip();
        if (!e.contains("://")) {
            e = "https://" + e;
        }
        while (e.endsWith("/")) {
            e = e.substring(0, e.length() - 1);
        }
        URI u = URI.create(e);
        this.base = config.pathStyle() ? URI.create(e + "/" + config.bucket())
                : URI.create(u.getScheme() + "://" + config.bucket() + "." + u.getRawAuthority());
        this.http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(20)).build();
    }

    public Config config() {
        return config;
    }

    /** Uploads a file under the prefix; returns the full key. */
    public String put(Path file, String name) throws IOException {
        String key = config.prefix() + name;
        long size = Files.size(file);
        if (size <= PART) {
            send("PUT", key, Map.of(), HttpRequest.BodyPublishers.ofFile(file), 200);
            return key;
        }
        String upload = text(send("POST", key, Map.of("uploads", ""), HttpRequest.BodyPublishers.noBody(), 200),
                "UploadId");
        try {
            StringBuilder done = new StringBuilder("<CompleteMultipartUpload>");
            int n = 1;
            for (long at = 0; at < size; at += PART, n++) {
                byte[] part = read(file, at, (int) Math.min(PART, size - at));
                HttpResponse<byte[]> r = send("PUT", key, Map.of("partNumber", String.valueOf(n), "uploadId", upload),
                        HttpRequest.BodyPublishers.ofByteArray(part), 200);
                String etag = r.headers().firstValue("etag").orElseThrow(() -> new IOException("no ETag for a part"));
                done.append("<Part><PartNumber>").append(n).append("</PartNumber><ETag>").append(xml(etag))
                        .append("</ETag></Part>");
            }
            done.append("</CompleteMultipartUpload>");
            HttpResponse<byte[]> r = send("POST", key, Map.of("uploadId", upload),
                    HttpRequest.BodyPublishers.ofString(done.toString()), 200);
            // S3 can answer 200 with an error in the body.
            if (new String(r.body(), StandardCharsets.UTF_8).contains("<Error>")) {
                throw new IOException("the storage refused to finish the upload: " + error(r.body()));
            }
            return key;
        } catch (IOException | RuntimeException e) {
            try {
                send("DELETE", key, Map.of("uploadId", upload), HttpRequest.BodyPublishers.noBody(), 204);
            } catch (IOException ignored) {
                // the bucket's lifecycle rules clean it up
            }
            throw e;
        }
    }

    /** Objects whose names (after the prefix) start with {@code start}, oldest first. */
    public List<Item> list(String start) throws IOException {
        List<Item> all = new ArrayList<>();
        String token = null;
        do {
            Map<String, String> q = new TreeMap<>();
            q.put("list-type", "2");
            q.put("prefix", config.prefix() + start);
            if (token != null) {
                q.put("continuation-token", token);
            }
            Document d = parse(send("GET", "", q, HttpRequest.BodyPublishers.noBody(), 200).body());
            NodeList contents = d.getElementsByTagName("Contents");
            for (int i = 0; i < contents.getLength(); i++) {
                Element c = (Element) contents.item(i);
                all.add(new Item(child(c, "Key"), Long.parseLong(child(c, "Size")), Instant.parse(child(c, "LastModified"))));
            }
            token = "true".equals(first(d, "IsTruncated")) ? first(d, "NextContinuationToken") : null;
        } while (token != null && !token.isEmpty());
        all.sort((a, b) -> a.modified().equals(b.modified()) ? a.key().compareTo(b.key()) : a.modified().compareTo(b.modified()));
        return all;
    }

    /** Downloads an object (a full key) to a file, through a .part file. */
    public void get(String key, Path to) throws IOException {
        Path part = to.resolveSibling(to.getFileName() + ".part");
        HttpResponse<InputStream> r = exchange("GET", key, Map.of(), HttpRequest.BodyPublishers.noBody(),
                HttpResponse.BodyHandlers.ofInputStream());
        try (InputStream in = r.body()) {
            if (r.statusCode() != 200) {
                throw new IOException("the storage answered " + r.statusCode() + ": " + error(in.readAllBytes()));
            }
            Files.copy(in, part, StandardCopyOption.REPLACE_EXISTING);
            Files.move(part, to, StandardCopyOption.REPLACE_EXISTING);
        } finally {
            Files.deleteIfExists(part);
        }
    }

    public void delete(String key) throws IOException {
        send("DELETE", key, Map.of(), HttpRequest.BodyPublishers.noBody(), 204);
    }

    /**
     * Deletes all but the newest {@code keep} backups named {@code start} and a time; returns what was deleted. Other
     * names stay: "world-" is also how the backups of a world called world-2 start.
     */
    public List<String> prune(String start, int keep) throws IOException {
        String from = config.prefix() + start;
        List<Item> all = list(start).stream()
                .filter(i -> i.key().startsWith(from) && i.key().substring(from.length()).matches("\\d{8}-\\d{6}\\.zip")).toList();
        List<String> gone = new ArrayList<>();
        for (int i = 0; i < all.size() - keep; i++) {
            delete(all.get(i).key());
            gone.add(all.get(i).key());
        }
        return gone;
    }

    private HttpResponse<byte[]> send(String method, String key, Map<String, String> query,
                                      HttpRequest.BodyPublisher body, int expect) throws IOException {
        HttpResponse<byte[]> r = exchange(method, key, query, body, HttpResponse.BodyHandlers.ofByteArray());
        if (r.statusCode() != expect && !(r.statusCode() / 100 == 2 && expect / 100 == 2)) {
            throw new IOException("the storage answered " + r.statusCode() + ": " + error(r.body()));
        }
        return r;
    }

    private <T> HttpResponse<T> exchange(String method, String key, Map<String, String> query,
                                         HttpRequest.BodyPublisher body, HttpResponse.BodyHandler<T> handler)
            throws IOException {
        String path = base.getRawPath() + "/" + encodePath(key);
        if (key.isEmpty() && !config.pathStyle()) {
            path = "/";
        }
        String canonicalQuery = canonicalQuery(query);
        URI uri = URI.create(base.getScheme() + "://" + base.getRawAuthority() + path
                + (canonicalQuery.isEmpty() ? "" : "?" + canonicalQuery));
        Map<String, String> headers = sign(method, uri, path, canonicalQuery, Instant.now());
        HttpRequest.Builder b = HttpRequest.newBuilder(uri).timeout(Duration.ofMinutes(30)).method(method, body);
        headers.forEach((k, v) -> {
            if (!k.equals("host")) {
                b.header(k, v);
            }
        });
        try {
            return http.send(b.build(), handler);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IOException("interrupted");
        }
    }

    /** The headers to send, Authorization included (SigV4 with an unsigned payload). */
    Map<String, String> sign(String method, URI uri, String path, String canonicalQuery, Instant now) {
        String date = AMZ.format(now);
        String day = date.substring(0, 8);
        String region = config.region().isBlank() ? "auto" : config.region();
        TreeMap<String, String> headers = new TreeMap<>();
        headers.put("host", uri.getRawAuthority());
        headers.put("x-amz-content-sha256", UNSIGNED);
        headers.put("x-amz-date", date);
        StringBuilder canonicalHeaders = new StringBuilder();
        headers.forEach((k, v) -> canonicalHeaders.append(k).append(':').append(v.strip()).append('\n'));
        String signed = String.join(";", headers.keySet());
        String request = method + "\n" + path + "\n" + canonicalQuery + "\n" + canonicalHeaders + "\n" + signed + "\n" + UNSIGNED;
        String scope = day + "/" + region + "/s3/aws4_request";
        String toSign = "AWS4-HMAC-SHA256\n" + date + "\n" + scope + "\n" + hex(sha256(request.getBytes(StandardCharsets.UTF_8)));
        byte[] k = hmac(("AWS4" + config.secretKey()).getBytes(StandardCharsets.UTF_8), day);
        k = hmac(k, region);
        k = hmac(k, "s3");
        k = hmac(k, "aws4_request");
        String signature = hex(hmac(k, toSign));
        headers.put("authorization", "AWS4-HMAC-SHA256 Credential=" + config.accessKey() + "/" + scope
                + ", SignedHeaders=" + signed + ", Signature=" + signature);
        return headers;
    }

    static String canonicalQuery(Map<String, String> query) {
        StringBuilder s = new StringBuilder();
        new TreeMap<>(query).forEach((k, v) -> {
            if (!s.isEmpty()) {
                s.append('&');
            }
            s.append(encode(k)).append('=').append(encode(v));
        });
        return s.toString();
    }

    /** Each part of a key encoded, the slashes kept. */
    static String encodePath(String key) {
        return java.util.Arrays.stream(key.split("/", -1)).map(ObjectStore::encode)
                .collect(java.util.stream.Collectors.joining("/"));
    }

    /** RFC 3986 encoding as SigV4 wants it. */
    static String encode(String s) {
        return URLEncoder.encode(s, StandardCharsets.UTF_8).replace("+", "%20").replace("*", "%2A").replace("%7E", "~");
    }

    private static byte[] read(Path file, long at, int length) throws IOException {
        byte[] b = new byte[length];
        try (RandomAccessFile f = new RandomAccessFile(file.toFile(), "r")) {
            f.seek(at);
            f.readFully(b);
        }
        return b;
    }

    private static Document parse(byte[] body) throws IOException {
        try {
            DocumentBuilderFactory f = DocumentBuilderFactory.newInstance();
            f.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
            f.setExpandEntityReferences(false);
            return f.newDocumentBuilder().parse(new ByteArrayInputStream(body));
        } catch (Exception e) {
            throw new IOException("the storage sent something that is not XML");
        }
    }

    private static String text(HttpResponse<byte[]> r, String tag) throws IOException {
        String v = first(parse(r.body()), tag);
        if (v.isEmpty()) {
            throw new IOException("the storage did not send " + tag);
        }
        return v;
    }

    private static String first(Document d, String tag) {
        NodeList n = d.getElementsByTagName(tag);
        return n.getLength() == 0 ? "" : n.item(0).getTextContent();
    }

    private static String child(Element e, String tag) {
        NodeList n = e.getElementsByTagName(tag);
        return n.getLength() == 0 ? "" : n.item(0).getTextContent();
    }

    /** The code and message of an S3 error body, or a short piece of whatever came back. */
    private static String error(byte[] body) {
        String s = new String(body, StandardCharsets.UTF_8);
        try {
            Document d = parse(body);
            String code = first(d, "Code");
            if (!code.isEmpty()) {
                String message = first(d, "Message");
                return code + (message.isEmpty() ? "" : " (" + message + ")");
            }
        } catch (IOException ignored) {
            // not XML
        }
        s = s.strip();
        return s.isEmpty() ? "no details" : s.substring(0, Math.min(200, s.length()));
    }

    private static String xml(String s) {
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
    }

    private static byte[] sha256(byte[] b) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(b);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    private static byte[] hmac(byte[] key, String data) {
        try {
            Mac m = Mac.getInstance("HmacSHA256");
            m.init(new SecretKeySpec(key, "HmacSHA256"));
            return m.doFinal(data.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    private static String hex(byte[] b) {
        return HexFormat.of().formatHex(b).toLowerCase(Locale.ROOT);
    }
}
