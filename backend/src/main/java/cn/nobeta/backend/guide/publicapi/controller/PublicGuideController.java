package cn.nobeta.backend.guide.publicapi.controller;

import cn.nobeta.backend.common.response.ApiResponse;
import cn.nobeta.backend.guide.dto.GuidePublicDetailResponse;
import cn.nobeta.backend.guide.dto.GuidePublicListItemResponse;
import cn.nobeta.backend.guide.service.GuidePublicService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/public/guides")
public class PublicGuideController {

    private final GuidePublicService guidePublicService;

    public PublicGuideController(GuidePublicService guidePublicService) {
        this.guidePublicService = guidePublicService;
    }

    @GetMapping
    public ApiResponse<List<GuidePublicListItemResponse>> list() {
        return ApiResponse.success(guidePublicService.listPublished());
    }

    @GetMapping("/{slug}")
    public ApiResponse<GuidePublicDetailResponse> detail(@PathVariable String slug) {
        return ApiResponse.success(guidePublicService.detailBySlug(slug));
    }
}
