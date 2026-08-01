package cn.nobeta.backend.auth.dto;

import cn.nobeta.backend.auth.security.AdminUserPrincipal;

public record CurrentAdminResponse(
    Long id,
    String username,
    String displayName
) {

    public static CurrentAdminResponse fromPrincipal(AdminUserPrincipal principal) {
        return new CurrentAdminResponse(
            principal.getId(),
            principal.getUsername(),
            principal.getDisplayName()
        );
    }
}
