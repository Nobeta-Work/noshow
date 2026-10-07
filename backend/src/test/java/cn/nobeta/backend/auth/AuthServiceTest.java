package cn.nobeta.backend.auth;

import cn.nobeta.backend.auth.dto.LoginRequest;
import cn.nobeta.backend.auth.service.AuthService;
import cn.nobeta.backend.common.exception.BusinessException;
import cn.nobeta.backend.config.SsoProperties;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.web.context.SecurityContextRepository;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

class AuthServiceTest {
    @Test void ssoModeRejectsPasswordLoginBeforeCheckingCredentials() {
        var manager = mock(AuthenticationManager.class);
        var service = new AuthService(manager, mock(SecurityContextRepository.class),
            new SsoProperties(true, "https://auth.test", "noshow", "secret", "", "https://portal.test"));
        assertThatThrownBy(() -> service.login(new LoginRequest("admin", "password"),
            new MockHttpServletRequest(), new MockHttpServletResponse()))
            .isInstanceOf(BusinessException.class).hasMessage("请使用 Para Auth 登录");
        verifyNoInteractions(manager);
    }
}
