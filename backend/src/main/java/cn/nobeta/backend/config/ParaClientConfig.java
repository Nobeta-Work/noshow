package cn.nobeta.backend.config;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.ClientAuthenticationMethod;

@Configuration
@ConditionalOnProperty(name = "app.sso.enabled", havingValue = "true")
public class ParaClientConfig {
    @Bean
    ClientRegistrationRepository paraClients(SsoProperties sso) {
        if (sso.clientId().isBlank() || sso.clientSecret().isBlank()) {
            throw new IllegalArgumentException("Para Auth client ID and secret are required when SSO is enabled");
        }
        String issuer = sso.issuer();
        return new InMemoryClientRegistrationRepository(ClientRegistration.withRegistrationId("para")
            .clientName("Para Auth").clientId(sso.clientId()).clientSecret(sso.clientSecret())
            .clientAuthenticationMethod(ClientAuthenticationMethod.CLIENT_SECRET_BASIC)
            .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
            .redirectUri(sso.redirectUri()).scope("openid")
            .issuerUri(issuer).authorizationUri(issuer + "/oauth2/authorize")
            .tokenUri(issuer + "/oauth2/token").jwkSetUri(issuer + "/oauth2/jwks")
            .userInfoUri(issuer + "/userinfo").userNameAttributeName("sub").build());
    }
}
