package cn.nobeta.backend.presence;

import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import java.util.function.LongSupplier;
import java.util.regex.Pattern;

/** Single-instance estimate of active visits. No account, IP address or database is involved. */
@Service
public class PresenceService {

    private static final long WINDOW_NANOS = TimeUnit.SECONDS.toNanos(45);
    private static final Pattern VISIT_ID = Pattern.compile(
        "[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}",
        Pattern.CASE_INSENSITIVE
    );

    private final LongSupplier nanoTime;
    private final int capacity;
    private final LinkedHashMap<UUID, Long> visits = new LinkedHashMap<>(16, 0.75f, true);

    public PresenceService() {
        this(System::nanoTime, 10_000);
    }

    PresenceService(LongSupplier nanoTime, int capacity) {
        this.nanoTime = nanoTime;
        this.capacity = capacity;
    }

    public synchronized int online(String visitId) {
        long now = nanoTime.getAsLong();
        // Every refresh moves its entry to the end. Only the oldest prefix can expire.
        var oldest = visits.values().iterator();
        while (oldest.hasNext() && now - oldest.next() >= WINDOW_NANOS) {
            oldest.remove();
        }
        if (visitId != null && VISIT_ID.matcher(visitId).matches()) {
            visits.put(UUID.fromString(visitId), now);
            if (visits.size() > capacity) {
                visits.remove(visits.keySet().iterator().next());
            }
        }
        return visits.size();
    }
}
