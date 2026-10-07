package cn.nobeta.backend.auth;

import cn.nobeta.backend.auth.controller.AuthController;
import cn.nobeta.backend.auth.mapper.AdminUserMapper;
import cn.nobeta.backend.auth.service.AuthService;
import cn.nobeta.backend.auth.service.ParaOidcUserService;
import cn.nobeta.backend.auth.security.AdminUserPrincipal;
import cn.nobeta.backend.config.ParaClientConfig;
import cn.nobeta.backend.config.SecurityConfig;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.hamcrest.Matchers.*;

@WebMvcTest(properties = {"app.cors.allowed-origins=https://portal.test", "app.sso.enabled=true",
    "app.sso.issuer=https://auth.test", "app.sso.client-id=noshow", "app.sso.client-secret=test-secret",
    "app.sso.redirect-uri=https://portal.test/login/oauth2/code/para", "app.sso.frontend-url=https://portal.test"})
@ContextConfiguration(classes = {AuthController.class, SecurityConfig.class, ParaClientConfig.class})
class SsoSecurityTest {
    @Autowired MockMvc mvc;
    @MockitoBean AuthService authService;
    @MockitoBean ParaOidcUserService oidcUsers;
    @MockitoBean AdminUserMapper admins;
    @MockitoBean AuthenticationManager authenticationManager;

    @Test void anonymousAdminRequestGetsJson401() throws Exception {
        mvc.perform(get("/api/admin/auth/me")).andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test void ordinaryAuthenticatedAccountHasNoAdminAccess() throws Exception {
        mvc.perform(get("/api/admin/auth/me").with(user("ordinary").roles("USER")))
            .andExpect(status().isForbidden());
    }

    @Test void oldPasswordSessionCannotBypassSso() throws Exception {
        mvc.perform(get("/api/admin/auth/me").with(user(new AdminUserPrincipal(1L, "admin", "", "Admin", true))))
            .andExpect(status().isUnauthorized());
    }

    @Test void publicConfigurationNeverExposesSecret() throws Exception {
        mvc.perform(get("/api/admin/auth/config")).andExpect(status().isOk())
            .andExpect(jsonPath("$.data.ssoEnabled").value(true))
            .andExpect(content().string(not(containsString("test-secret"))));
        mvc.perform(get("/api/admin/auth/csrf")).andExpect(status().isOk())
            .andExpect(jsonPath("$.data.token").isNotEmpty());
    }

    @Test void browserWritesRequireCsrf() throws Exception {
        mvc.perform(post("/api/admin/auth/logout").with(user("admin").roles("ADMIN")))
            .andExpect(status().isForbidden());
        mvc.perform(post("/api/admin/auth/logout").with(user("admin").roles("ADMIN")).with(csrf()))
            .andExpect(status().isOk());
    }

    @Test void authorizationUsesStateNonceAndS256Pkce() throws Exception {
        mvc.perform(get("/oauth2/authorization/para")).andExpect(status().isFound())
            .andExpect(header().string("Location", allOf(startsWith("https://auth.test/oauth2/authorize?"),
                containsString("state="), containsString("nonce="), containsString("code_challenge="),
                containsString("code_challenge_method=S256"), containsString("scope=openid"),
                not(containsString("test-secret")))));
    }

    @Test void callbackWithoutSavedStateFails() throws Exception {
        mvc.perform(get("/login/oauth2/code/para").param("code", "forged").param("state", "wrong"))
            .andExpect(status().isFound())
            .andExpect(redirectedUrl("https://portal.test/admin/login?error=sso_failed"));
    }
}
