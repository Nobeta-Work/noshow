package online.faramita.backend.guide.service;

import online.faramita.backend.common.exception.BusinessException;
import online.faramita.backend.guide.dto.GuidePublicDetailResponse;
import online.faramita.backend.guide.dto.GuidePublicListItemResponse;
import online.faramita.backend.guide.mapper.GuideProjectMapper;
import online.faramita.backend.guide.model.GuideProject;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class GuidePublicService {

    private final GuideProjectMapper guideProjectMapper;

    public GuidePublicService(GuideProjectMapper guideProjectMapper) {
        this.guideProjectMapper = guideProjectMapper;
    }

    public List<GuidePublicListItemResponse> listPublished() {
        return guideProjectMapper.findPublishedList().stream()
            .map(this::toPublicListItem)
            .toList();
    }

    public GuidePublicDetailResponse detailBySlug(String slug) {
        GuideProject project = guideProjectMapper.findPublishedBySlug(slug);
        if (project == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "GUIDE_NOT_FOUND", "GUIDE 不存在或未发布");
        }

        return toPublicDetail(project);
    }

    private GuidePublicListItemResponse toPublicListItem(GuideProject project) {
        return new GuidePublicListItemResponse(
            project.getSlug(),
            project.getTitle(),
            project.getSubtitle(),
            project.getDescription(),
            project.getLogoUrl(),
            project.getMainActionType(),
            project.getMainExternalUrl(),
            project.getMainFileId(),
            project.getMainLinkLabel(),
            project.getSecondaryActionType(),
            project.getSecondaryExternalUrl(),
            project.getSecondaryFileId(),
            project.getSecondaryLinkLabel(),
            firstNonBlank(project.getDownloadUrl(), project.getMainExternalUrl()),
            firstNonBlank(project.getDownloadLabel(), project.getMainLinkLabel()),
            firstNonBlank(project.getWebVersionUrl(), project.getSecondaryExternalUrl()),
            firstNonBlank(project.getWebVersionLabel(), project.getSecondaryLinkLabel()),
            project.getSortOrder()
        );
    }

    private GuidePublicDetailResponse toPublicDetail(GuideProject project) {
        return new GuidePublicDetailResponse(
            project.getSlug(),
            project.getTitle(),
            project.getSubtitle(),
            project.getDescription(),
            project.getLogoUrl(),
            project.getMarkdownContent(),
            project.getMainActionType(),
            project.getMainExternalUrl(),
            project.getMainFileId(),
            project.getMainLinkLabel(),
            project.getSecondaryActionType(),
            project.getSecondaryExternalUrl(),
            project.getSecondaryFileId(),
            project.getSecondaryLinkLabel(),
            firstNonBlank(project.getDownloadUrl(), project.getMainExternalUrl()),
            firstNonBlank(project.getDownloadLabel(), project.getMainLinkLabel()),
            firstNonBlank(project.getWebVersionUrl(), project.getSecondaryExternalUrl()),
            firstNonBlank(project.getWebVersionLabel(), project.getSecondaryLinkLabel()),
            project.getSortOrder()
        );
    }

    private String firstNonBlank(String... values) {
        for (String value : values) {
            if (value != null) {
                String trimmed = value.trim();
                if (!trimmed.isEmpty()) {
                    return trimmed;
                }
            }
        }
        return null;
    }
}
