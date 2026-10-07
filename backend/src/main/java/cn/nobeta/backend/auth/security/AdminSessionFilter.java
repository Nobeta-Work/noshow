package cn.nobeta.backend.auth.security;

import cn.nobeta.backend.auth.mapper.AdminUserMapper;
import cn.nobeta.backend.auth.model.AdminUser;
import cn.nobeta.backend.config.SsoProperties;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;

public class AdminSessionFilter extends OncePerRequestFilter {
    private final AdminUserMapper admins;
    private final SsoProperties sso;

    public AdminSessionFilter(AdminUserMapper admins, SsoProperties sso) {
        this.admins = admins;
        this.sso = sso;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String path = request.getRequestURI().substring(request.getContextPath().length());
        if (path.startsWith("/api/admin/") && auth != null
                && auth.getPrincipal() instanceof AdminUserPrincipal principal) {
            AdminUser admin = principal instanceof SsoAdminPrincipal identity
                ? admins.findBySso(identity.getIssuer().toString(), identity.getSubject())
                : sso.enabled() ? null : admins.findById(principal.getId());
            if (admin == null || !Boolean.TRUE.equals(admin.getEnabled()) || !admin.getId().equals(principal.getId())) {
                SecurityContextHolder.clearContext();
                if (request.getSession(false) != null) request.getSession(false).invalidate();
            }
        }
        chain.doFilter(request, response);
    }
}
