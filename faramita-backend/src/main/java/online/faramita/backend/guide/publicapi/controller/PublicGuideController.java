package online.faramita.backend.guide.publicapi.controller;

import online.faramita.backend.common.response.ApiResponse;
import online.faramita.backend.guide.dto.GuidePublicDetailResponse;
import online.faramita.backend.guide.dto.GuidePublicListItemResponse;
import online.faramita.backend.guide.service.GuidePublicService;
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
