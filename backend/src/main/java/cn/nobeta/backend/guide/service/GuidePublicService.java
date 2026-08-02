package cn.nobeta.backend.guide.service;

import cn.nobeta.backend.common.exception.BusinessException;
import cn.nobeta.backend.guide.dto.GuidePublicDetailResponse;
import cn.nobeta.backend.guide.dto.GuidePublicListItemResponse;
import cn.nobeta.backend.guide.mapper.GuideProjectMapper;
import cn.nobeta.backend.guide.model.GuideProject;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class GuidePublicService {

    private final GuideProjectMapper guideProjectMapper;

    public GuidePublicService(GuideProjectMapper guideProjectMapper) {
        this.guideProjectMapper = guideProjectMapper;
    }

    public List<GuidePublicListItemResponse> listPublic() {
        return guideProjectMapper.findPublicList().stream()
            .map(this::toPublicListItem)
            .toList();
    }

    public GuidePublicDetailResponse detailBySlug(String slug) {
        GuideProject project = guideProjectMapper.findPublicBySlug(slug);
        if (project == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "GUIDE_NOT_FOUND", "GUIDE does not exist or is not public");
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
            project.getStatus(),
            project.getMainUrl(),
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
            project.getMainUrl(),
            project.getMainLabel(),
            project.getSubUrl(),
            project.getSubLabel(),
            project.getMarkdownContent(),
            project.getStatus(),
            project.getSortOrder()
        );
    }
}
