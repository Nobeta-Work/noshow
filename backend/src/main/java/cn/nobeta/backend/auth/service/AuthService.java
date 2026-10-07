package cn.nobeta.backend.auth.service;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import cn.nobeta.backend.auth.dto.CurrentAdminResponse;
import cn.nobeta.backend.auth.dto.LoginRequest;
import cn.nobeta.backend.auth.security.AdminUserPrincipal;
import cn.nobeta.backend.common.exception.BusinessException;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Service;
import cn.nobeta.backend.config.SsoProperties;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;
    private final SsoProperties sso;

    public AuthService(
        AuthenticationManager authenticationManager,
        SecurityContextRepository securityContextRepository,
        SsoProperties sso
    ) {
        this.authenticationManager = authenticationManager;
        this.securityContextRepository = securityContextRepository;
        this.sso = sso;
    }

    public CurrentAdminResponse login(
        LoginRequest request,
        HttpServletRequest httpServletRequest,
        HttpServletResponse httpServletResponse
    ) {
        if (sso.enabled()) {
            throw new BusinessException(HttpStatus.FORBIDDEN, "SSO_REQUIRED", "请使用 Para Auth 登录");
        }
        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(request.username(), request.password())
            );
        } catch (BadCredentialsException ex) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "账号或密码错误");
        }

        if (httpServletRequest.getSession(false) != null) httpServletRequest.changeSessionId();
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, httpServletRequest, httpServletResponse);

        AdminUserPrincipal principal = (AdminUserPrincipal) authentication.getPrincipal();
        return CurrentAdminResponse.fromPrincipal(principal);
    }

    public CurrentAdminResponse currentAdmin(AdminUserPrincipal principal) {
        if (principal == null) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "请先登录");
        }
        return CurrentAdminResponse.fromPrincipal(principal);
    }

    public void logout(HttpServletRequest request, HttpServletResponse response) {
        SecurityContextLogoutHandler logoutHandler = new SecurityContextLogoutHandler();
        logoutHandler.logout(request, response, SecurityContextHolder.getContext().getAuthentication());
        SecurityContextHolder.clearContext();
    }
}
