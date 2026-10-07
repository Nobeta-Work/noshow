package cn.nobeta.backend.auth;

import cn.nobeta.backend.auth.mapper.AdminUserMapper;
import cn.nobeta.backend.auth.model.AdminUser;
import cn.nobeta.backend.auth.security.SsoAdminPrincipal;
import cn.nobeta.backend.auth.service.ParaOidcUserService;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import java.time.Instant;
import java.util.Map;
import java.util.Set;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class ParaOidcUserServiceTest {
    private final AdminUserMapper admins = mock(AdminUserMapper.class);
    private final ParaOidcUserService service = new ParaOidcUserService(admins);

    private OidcUserRequest request() {
        var client = ClientRegistration.withRegistrationId("para").clientId("noshow").clientSecret("secret")
            .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
            .redirectUri("https://portal.test/login/oauth2/code/para").scope("openid")
            .authorizationUri("https://auth.test/oauth2/authorize").tokenUri("https://auth.test/oauth2/token")
            .issuerUri("https://auth.test").jwkSetUri("https://auth.test/oauth2/jwks").build();
        var now = Instant.now();
        var token = new OidcIdToken("verified-token", now, now.plusSeconds(300),
            Map.of("iss", "https://auth.test", "sub", "stable-subject", "aud", "noshow"));
        return new OidcUserRequest(client,
            new OAuth2AccessToken(OAuth2AccessToken.TokenType.BEARER, "access", now, now.plusSeconds(300), Set.of("openid")), token);
    }

    @Test void retainsLocalAdminOwnershipAndAuthority() {
        var admin = new AdminUser();
        admin.setId(7L); admin.setUsername("local-admin"); admin.setDisplayName("管理员"); admin.setEnabled(true);
        when(admins.findBySso("https://auth.test", "stable-subject")).thenReturn(admin);
        var principal = (SsoAdminPrincipal) service.loadUser(request());
        assertThat(principal.getId()).isEqualTo(7L);
        assertThat(principal.getUsername()).isEqualTo("local-admin");
        assertThat(principal.getSubject()).isEqualTo("stable-subject");
        assertThat(principal.getAuthorities()).extracting("authority").containsExactly("ROLE_ADMIN");
    }

    @Test void unboundIdentityIsRejected() {
        assertThatThrownBy(() -> service.loadUser(request())).isInstanceOf(OAuth2AuthenticationException.class);
        verify(admins).findBySso("https://auth.test", "stable-subject");
        verify(admins, never()).insert(any());
    }

    @Test void disabledAdminIsRejected() {
        var admin = new AdminUser(); admin.setEnabled(false);
        when(admins.findBySso(anyString(), anyString())).thenReturn(admin);
        assertThatThrownBy(() -> service.loadUser(request())).isInstanceOf(OAuth2AuthenticationException.class);
    }
}
