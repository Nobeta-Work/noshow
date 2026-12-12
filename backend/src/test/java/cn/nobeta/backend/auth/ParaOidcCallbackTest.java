package cn.nobeta.backend.auth;

import cn.nobeta.backend.auth.controller.AuthController;
import cn.nobeta.backend.auth.dto.CurrentAdminResponse;
import cn.nobeta.backend.auth.mapper.AdminUserMapper;
import cn.nobeta.backend.auth.model.AdminUser;
import cn.nobeta.backend.auth.security.SsoAdminPrincipal;
import cn.nobeta.backend.auth.service.AuthService;
import cn.nobeta.backend.auth.service.ParaOidcUserService;
import cn.nobeta.backend.config.ParaClientConfig;
import cn.nobeta.backend.config.SecurityConfig;
import com.nimbusds.jose.*;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Exercises the real Spring OIDC filters, token exchange, JWKS and local identity binding. */
@WebMvcTest(properties = {"app.cors.allowed-origins=https://portal.test", "app.sso.enabled=true",
    "app.sso.client-id=noshow", "app.sso.client-secret=fixture-secret",
    "app.sso.redirect-uri=https://portal.test/login/oauth2/code/para", "app.sso.frontend-url=https://portal.test"})
@ContextConfiguration(classes = {AuthController.class, SecurityConfig.class, ParaClientConfig.class, ParaOidcUserService.class})
class ParaOidcCallbackTest {
    private static final RSAKey SIGNING_KEY;
    private static final RSAKey OTHER_KEY;
    private static final HttpServer PROVIDER;
    private static final String ISSUER;
    private static volatile String idToken;
    private static volatile Map<String, String> exchange;
    private static volatile String clientAuthorization;

    static {
        try {
            SIGNING_KEY = new RSAKeyGenerator(2048).keyID("auth-signing").generate();
            OTHER_KEY = new RSAKeyGenerator(2048).keyID("auth-signing").generate();
            PROVIDER = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            ISSUER = "http://127.0.0.1:" + PROVIDER.getAddress().getPort() + "/auth";
            PROVIDER.createContext("/auth/oauth2/jwks", request -> {
                byte[] body = new JWKSet(SIGNING_KEY.toPublicJWK()).toString().getBytes(StandardCharsets.UTF_8);
                request.getResponseHeaders().set("Content-Type", "application/json");
                request.sendResponseHeaders(200, body.length);
                try (var stream = request.getResponseBody()) { stream.write(body); }
            });
            PROVIDER.createContext("/auth/oauth2/token", request -> {
                exchange = parameters(new String(request.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
                clientAuthorization = request.getRequestHeaders().getFirst("Authorization");
                byte[] body = ("{\"access_token\":\"fixture-access\",\"token_type\":\"Bearer\","
                    + "\"expires_in\":300,\"scope\":\"openid\",\"id_token\":\"" + idToken + "\"}")
                    .getBytes(StandardCharsets.UTF_8);
                request.getResponseHeaders().set("Content-Type", "application/json");
                request.sendResponseHeaders(200, body.length);
                try (var stream = request.getResponseBody()) { stream.write(body); }
            });
            PROVIDER.start();
        } catch (Exception error) { throw new ExceptionInInitializerError(error); }
    }

    @DynamicPropertySource static void properties(DynamicPropertyRegistry properties) {
        properties.add("app.sso.issuer", () -> ISSUER);
    }
    @AfterAll static void stopProvider() { PROVIDER.stop(0); }

    @Autowired MockMvc mvc;
    @MockitoBean AuthService authService;
    @MockitoBean AdminUserMapper admins;
    @MockitoBean AuthenticationManager authenticationManager;

    @BeforeEach void bindAdmin() {
        var admin = new AdminUser();
        admin.setId(7L); admin.setUsername("local-admin"); admin.setDisplayName("Admin"); admin.setEnabled(true);
        when(admins.findBySso(ISSUER, "stable-subject")).thenReturn(admin);
        when(authService.currentAdmin(any())).thenAnswer(call -> CurrentAdminResponse.fromPrincipal(call.getArgument(0)));
    }

    private static Map<String, String> parameters(String query) {
        var values = new HashMap<String, String>();
        for (String field : query.split("&")) {
            String[] parts = field.split("=", 2);
            values.put(URLDecoder.decode(parts[0], StandardCharsets.UTF_8),
                parts.length == 2 ? URLDecoder.decode(parts[1], StandardCharsets.UTF_8) : "");
        }
        return values;
    }

    private record Login(MockHttpSession session, Map<String, String> parameters) {}

    private Login start(String invalidClaim) throws Exception {
        var request = mvc.perform(get("/oauth2/authorization/para")).andExpect(status().isFound()).andReturn();
        var authorization = parameters(URI.create(request.getResponse().getRedirectedUrl()).getRawQuery());
        Instant now = Instant.now();
        var claims = new JWTClaimsSet.Builder().subject("stable-subject")
            .issuer("issuer".equals(invalidClaim) ? "https://untrusted.test" : ISSUER)
            .audience("audience".equals(invalidClaim) ? "another-client" : "noshow")
            .issueTime(Date.from(now.minusSeconds(10)))
            .expirationTime(Date.from("expiry".equals(invalidClaim) ? now.minusSeconds(120) : now.plusSeconds(300)))
            .claim("nonce", "nonce".equals(invalidClaim) ? "wrong-nonce" : authorization.get("nonce")).build();
        var jwt = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.RS256).keyID("auth-signing").build(), claims);
        jwt.sign(new RSASSASigner("signature".equals(invalidClaim) ? OTHER_KEY : SIGNING_KEY));
        idToken = jwt.serialize();
        return new Login((MockHttpSession) request.getRequest().getSession(), authorization);
    }

    @Test void validSignedCallbackCreatesAdminSessionAndUsesBasicAndPkce() throws Exception {
        Login login = start("");
        mvc.perform(get("/login/oauth2/code/para").session(login.session())
            .param("code", "one-use-code").param("state", login.parameters().get("state")))
            .andExpect(redirectedUrl("https://portal.test/admin/login?sso=complete"));
        assertThat(clientAuthorization).isEqualTo("Basic " + Base64.getEncoder()
            .encodeToString("noshow:fixture-secret".getBytes(StandardCharsets.UTF_8)));
        assertThat(exchange).containsEntry("grant_type", "authorization_code").containsEntry("code", "one-use-code")
            .containsEntry("redirect_uri", "https://portal.test/login/oauth2/code/para");
        String challenge = Base64.getUrlEncoder().withoutPadding().encodeToString(MessageDigest.getInstance("SHA-256")
            .digest(exchange.get("code_verifier").getBytes(StandardCharsets.US_ASCII)));
        assertThat(challenge).isEqualTo(login.parameters().get("code_challenge"));
        var context = (SecurityContext) login.session().getAttribute("SPRING_SECURITY_CONTEXT");
        assertThat(context.getAuthentication().getPrincipal()).isInstanceOf(SsoAdminPrincipal.class);
        mvc.perform(get("/api/admin/auth/me").session(login.session())).andExpect(status().isOk())
            .andExpect(jsonPath("$.data.id").value(7));
        mvc.perform(get("/login/oauth2/code/para").session(login.session())
            .param("code", "one-use-code").param("state", login.parameters().get("state")))
            .andExpect(redirectedUrl("https://portal.test/admin/login?error=sso_failed"));
    }

    @ParameterizedTest @ValueSource(strings = {"issuer", "audience", "expiry", "nonce", "signature"})
    void invalidIdTokenCannotCreateAdminSession(String claim) throws Exception {
        Login login = start(claim);
        mvc.perform(get("/login/oauth2/code/para").session(login.session())
            .param("code", "code").param("state", login.parameters().get("state")))
            .andExpect(redirectedUrl("https://portal.test/admin/login?error=sso_failed"));
        assertThat(login.session().getAttribute("SPRING_SECURITY_CONTEXT")).isNull();
        verifyNoInteractions(admins);
    }

    @Test void unboundIdentityCannotCreateAdminSession() throws Exception {
        when(admins.findBySso(ISSUER, "stable-subject")).thenReturn(null);
        Login login = start("");
        mvc.perform(get("/login/oauth2/code/para").session(login.session())
            .param("code", "code").param("state", login.parameters().get("state")))
            .andExpect(redirectedUrl("https://portal.test/admin/login?error=access_denied"));
        assertThat(login.session().getAttribute("SPRING_SECURITY_CONTEXT")).isNull();
    }

    @Test void removedBindingInvalidatesAnExistingSession() throws Exception {
        Login login = start("");
        mvc.perform(get("/login/oauth2/code/para").session(login.session())
            .param("code", "code").param("state", login.parameters().get("state")))
            .andExpect(redirectedUrl("https://portal.test/admin/login?sso=complete"));
        when(admins.findBySso(ISSUER, "stable-subject")).thenReturn(null);
        mvc.perform(get("/api/admin/auth/me").session(login.session())).andExpect(status().isUnauthorized());
        assertThat(login.session().isInvalid()).isTrue();
    }
}
