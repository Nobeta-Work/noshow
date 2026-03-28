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
            .map(project -> new GuidePublicListItemResponse(
                project.getSlug(),
                project.getTitle(),
                project.getSubtitle(),
                project.getDescription(),
                project.getLogoUrl(),
                project.getDownloadUrl(),
                project.getDownloadLabel(),
                project.getWebVersionUrl(),
                project.getWebVersionLabel(),
                project.getSortOrder()
            ))
            .toList();
    }

    public GuidePublicDetailResponse detailBySlug(String slug) {
        GuideProject project = guideProjectMapper.findPublishedBySlug(slug);
        if (project == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "GUIDE_NOT_FOUND", "GUIDE 不存在或未发布");
        }

        return new GuidePublicDetailResponse(
            project.getSlug(),
            project.getTitle(),
            project.getSubtitle(),
            project.getDescription(),
            project.getLogoUrl(),
            project.getMarkdownContent(),
            project.getDownloadUrl(),
            project.getDownloadLabel(),
            project.getWebVersionUrl(),
            project.getWebVersionLabel(),
            project.getSortOrder()
        );
    }
}
