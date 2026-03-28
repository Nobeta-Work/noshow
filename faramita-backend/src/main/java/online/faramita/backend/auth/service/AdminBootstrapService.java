package online.faramita.backend.auth.service;

import online.faramita.backend.auth.mapper.AdminUserMapper;
import online.faramita.backend.auth.model.AdminUser;
import online.faramita.backend.config.AdminInitProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class AdminBootstrapService {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrapService.class);

    @Bean
    public ApplicationRunner initializeAdminRunner(
        AdminUserMapper adminUserMapper,
        PasswordEncoder passwordEncoder,
        AdminInitProperties adminInitProperties
    ) {
        return args -> {
            if (!adminInitProperties.isEnabled()) {
                log.info("Admin initialization is disabled.");
                return;
            }

            if (adminUserMapper.countAll() > 0) {
                log.info("Admin user already exists, skip initialization.");
                return;
            }

            String username = normalize(adminInitProperties.getUsername());
            String password = adminInitProperties.getPassword();
            String displayName = normalize(adminInitProperties.getDisplayName());

            if (username == null || password == null || password.isBlank() || displayName == null) {
                log.warn("Admin initialization skipped because configuration is incomplete.");
                return;
            }

            AdminUser adminUser = new AdminUser();
            adminUser.setUsername(username);
            adminUser.setPasswordHash(passwordEncoder.encode(password));
            adminUser.setDisplayName(displayName);
            adminUser.setEnabled(true);

            adminUserMapper.insert(adminUser);
            log.info("Admin user initialized successfully: {}", username);
        };
    }

    private String normalize(String value) {
        if (value == null) {
            return null;
        }

        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
