package cn.nobeta.backend.auth.security;

import cn.nobeta.backend.auth.model.AdminUser;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.OidcUserInfo;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import java.util.Map;

/** Keeps the existing local admin ID for media and guide ownership. */
public class SsoAdminPrincipal extends AdminUserPrincipal implements OidcUser {
    private final OidcUser identity;

    public SsoAdminPrincipal(AdminUser admin, OidcUser identity) {
        super(admin.getId(), admin.getUsername(), "", admin.getDisplayName(), true);
        this.identity = identity;
    }

    @Override public Map<String, Object> getClaims() { return identity.getClaims(); }
    @Override public Map<String, Object> getAttributes() { return identity.getAttributes(); }
    @Override public OidcUserInfo getUserInfo() { return identity.getUserInfo(); }
    @Override public OidcIdToken getIdToken() { return identity.getIdToken(); }
    @Override public String getName() { return identity.getSubject(); }
}
