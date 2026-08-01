package cn.nobeta.backend.auth.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import cn.nobeta.backend.auth.dto.CurrentAdminResponse;
import cn.nobeta.backend.auth.dto.LoginRequest;
import cn.nobeta.backend.auth.security.AdminUserPrincipal;
import cn.nobeta.backend.auth.service.AuthService;
import cn.nobeta.backend.common.response.ApiResponse;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ApiResponse<CurrentAdminResponse> login(
        @Valid @RequestBody LoginRequest request,
        HttpServletRequest httpServletRequest,
        HttpServletResponse httpServletResponse
    ) {
        return ApiResponse.success(authService.login(request, httpServletRequest, httpServletResponse));
    }

    @GetMapping("/me")
    public ApiResponse<CurrentAdminResponse> me(@AuthenticationPrincipal AdminUserPrincipal principal) {
        return ApiResponse.success(authService.currentAdmin(principal));
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(HttpServletRequest request, HttpServletResponse response) {
        authService.logout(request, response);
        return ApiResponse.success("退出登录成功", null);
    }
}
