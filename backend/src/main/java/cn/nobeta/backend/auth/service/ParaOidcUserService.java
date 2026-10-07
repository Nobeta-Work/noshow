package cn.nobeta.backend.auth.service;

import cn.nobeta.backend.auth.mapper.AdminUserMapper;
import cn.nobeta.backend.auth.model.AdminUser;
import cn.nobeta.backend.auth.security.SsoAdminPrincipal;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Service;

@Service
public class ParaOidcUserService implements OAuth2UserService<OidcUserRequest, OidcUser> {
    private final AdminUserMapper admins;
    private final OidcUserService delegate = new OidcUserService();

    public ParaOidcUserService(AdminUserMapper admins) { this.admins = admins; }

    @Override
    public OidcUser loadUser(OidcUserRequest request) {
        // Spring validates the ID token before invoking this service.
        OidcUser identity = delegate.loadUser(request);
        AdminUser admin = admins.findBySso(identity.getIssuer().toString(), identity.getSubject());
        if (admin == null || !Boolean.TRUE.equals(admin.getEnabled())) {
            throw new OAuth2AuthenticationException(new OAuth2Error("access_denied"), "没有 NoShow 管理权限");
        }
        return new SsoAdminPrincipal(admin, identity);
    }
}
