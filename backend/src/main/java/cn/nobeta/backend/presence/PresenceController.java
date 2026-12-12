package cn.nobeta.backend.presence;

import cn.nobeta.backend.common.response.ApiResponse;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PresenceController {

    private final PresenceService presence;

    public PresenceController(PresenceService presence) {
        this.presence = presence;
    }

    @GetMapping("/api/public/presence")
    public ResponseEntity<ApiResponse<Presence>> online(
        @RequestHeader(value = "X-Noshow-Visit", required = false) String visitId
    ) {
        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(ApiResponse.success(new Presence(presence.online(visitId))));
    }

    public record Presence(int online) {}
}
