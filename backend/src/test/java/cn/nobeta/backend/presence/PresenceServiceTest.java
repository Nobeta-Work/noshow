package cn.nobeta.backend.presence;

import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicLong;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class PresenceServiceTest {

    private final AtomicLong seconds = new AtomicLong();
    private final PresenceService presence = new PresenceService(
        () -> TimeUnit.SECONDS.toNanos(seconds.get()), 32
    );

    @Test
    void countsEachVisitOnceAndExpiresFromItsLastHeartbeat() {
        String first = UUID.randomUUID().toString();
        assertEquals(1, presence.online(first));
        seconds.set(5);
        assertEquals(2, presence.online(UUID.randomUUID().toString()));
        seconds.set(15);
        assertEquals(2, presence.online(first.toUpperCase()));
        seconds.set(49);
        assertEquals(2, presence.online(null));
        seconds.set(50);
        assertEquals(1, presence.online(null));
        seconds.set(60);
        assertEquals(0, presence.online(null));
    }

    @Test
    void missingAndInvalidVisitsOnlyReadTheCurrentCount() {
        assertEquals(0, presence.online(null));
        assertEquals(0, presence.online("invalid"));
        assertEquals(0, presence.online("00000000-0000-0000-0000-000000000000"));
        assertEquals(0, presence.online("a-b-4-ab-c"));
        var response = new PresenceController(presence).online(UUID.randomUUID().toString());
        assertEquals("no-store", response.getHeaders().getCacheControl());
        assertNotNull(response.getBody());
        assertEquals(1, response.getBody().data().online());
        assertEquals(1, presence.online(""));
    }

    @Test
    void boundsTheNumberOfVisitsWithoutEvictingOnRefresh() {
        PresenceService small = new PresenceService(() -> 0, 2);
        String first = UUID.randomUUID().toString();
        assertEquals(1, small.online(first));
        assertEquals(2, small.online(UUID.randomUUID().toString()));
        assertEquals(2, small.online(first));
        assertEquals(2, small.online(UUID.randomUUID().toString()));
        assertEquals(2, small.online(null));
    }

    @Test
    void concurrentHeartbeatsDoNotDuplicateVisitors() throws Exception {
        var pool = Executors.newFixedThreadPool(8);
        var start = new CountDownLatch(1);
        try {
            List<String> ids = Stream.generate(() -> UUID.randomUUID().toString()).limit(12).toList();
            List<Future<?>> jobs = new ArrayList<>();
            for (int i = 0; i < 8; i++) {
                jobs.add(pool.submit(() -> {
                    start.await();
                    ids.forEach(presence::online);
                    return null;
                }));
            }
            start.countDown();
            for (Future<?> job : jobs) {
                job.get(5, TimeUnit.SECONDS);
            }
            assertEquals(12, presence.online(null));
        } finally {
            pool.shutdownNow();
        }
    }
}
