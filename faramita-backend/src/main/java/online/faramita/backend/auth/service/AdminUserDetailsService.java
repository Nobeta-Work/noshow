package online.faramita.backend.auth.service;

import online.faramita.backend.auth.mapper.AdminUserMapper;
import online.faramita.backend.auth.model.AdminUser;
import online.faramita.backend.auth.security.AdminUserPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class AdminUserDetailsService implements UserDetailsService {

    private final AdminUserMapper adminUserMapper;

    public AdminUserDetailsService(AdminUserMapper adminUserMapper) {
        this.adminUserMapper = adminUserMapper;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        AdminUser adminUser = adminUserMapper.findByUsername(username);
        if (adminUser == null) {
            throw new UsernameNotFoundException("Admin user not found");
        }
        return AdminUserPrincipal.from(adminUser);
    }
}
