package cn.nobeta.backend.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.sso")
public record SsoProperties(boolean enabled, String issuer, String clientId, String clientSecret,
                            String redirectUri, String frontendUrl) {
}
