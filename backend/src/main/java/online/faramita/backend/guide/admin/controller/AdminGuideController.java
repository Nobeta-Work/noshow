package online.faramita.backend.guide.admin.controller;

import jakarta.validation.Valid;
import online.faramita.backend.auth.security.AdminUserPrincipal;
import online.faramita.backend.common.response.ApiResponse;
import online.faramita.backend.guide.dto.GuideAdminDetailResponse;
import online.faramita.backend.guide.dto.GuideAdminListItemResponse;
import online.faramita.backend.guide.dto.GuideUpsertRequest;
import online.faramita.backend.guide.service.GuideAdminService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/guides")
public class AdminGuideController {

    private final GuideAdminService guideAdminService;

    public AdminGuideController(GuideAdminService guideAdminService) {
        this.guideAdminService = guideAdminService;
    }

    @GetMapping
    public ApiResponse<List<GuideAdminListItemResponse>> list() {
        return ApiResponse.success(guideAdminService.list());
    }

    @GetMapping("/{id}")
    public ApiResponse<GuideAdminDetailResponse> detail(@PathVariable Long id) {
        return ApiResponse.success(guideAdminService.detail(id));
    }

    @PostMapping
    public ApiResponse<GuideAdminDetailResponse> create(
        @Valid @RequestBody GuideUpsertRequest request,
        @AuthenticationPrincipal AdminUserPrincipal principal
    ) {
        return ApiResponse.success("GUIDE 创建成功", guideAdminService.create(request, principal));
    }

    @PutMapping("/{id}")
    public ApiResponse<GuideAdminDetailResponse> update(
        @PathVariable Long id,
        @Valid @RequestBody GuideUpsertRequest request,
        @AuthenticationPrincipal AdminUserPrincipal principal
    ) {
        return ApiResponse.success("GUIDE 更新成功", guideAdminService.update(id, request, principal));
    }
}
