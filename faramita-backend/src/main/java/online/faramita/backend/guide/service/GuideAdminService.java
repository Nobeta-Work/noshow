package online.faramita.backend.guide.service;

import online.faramita.backend.auth.security.AdminUserPrincipal;
import online.faramita.backend.common.exception.BusinessException;
import online.faramita.backend.guide.dto.GuideAdminDetailResponse;
import online.faramita.backend.guide.dto.GuideAdminListItemResponse;
import online.faramita.backend.guide.dto.GuideUpsertRequest;
import online.faramita.backend.guide.mapper.GuideProjectMapper;
import online.faramita.backend.guide.model.GuideProject;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class GuideAdminService {

    private final GuideProjectMapper guideProjectMapper;

    public GuideAdminService(GuideProjectMapper guideProjectMapper) {
        this.guideProjectMapper = guideProjectMapper;
    }

    public List<GuideAdminListItemResponse> list() {
        return guideProjectMapper.findAdminList().stream()
            .map(project -> new GuideAdminListItemResponse(
                project.getId(),
                project.getSlug(),
                project.getTitle(),
                project.getStatus(),
                project.getSortOrder(),
                project.getUpdatedAt()
            ))
            .toList();
    }

    public GuideAdminDetailResponse detail(Long id) {
        GuideProject project = requireById(id);
        return toAdminDetail(project);
    }

    @Transactional
    public GuideAdminDetailResponse create(GuideUpsertRequest request, AdminUserPrincipal principal) {
        ensureSlugUnique(request.slug(), null);

        GuideProject project = new GuideProject();
        project.setSlug(normalizeRequired(request.slug()));
        project.setTitle(normalizeRequired(request.title()));
        project.setSubtitle(normalizeNullable(request.subtitle()));
        project.setDescription(normalizeRequired(request.description()));
        project.setLogoUrl(normalizeNullable(request.logoUrl()));
        project.setMarkdownContent(normalizeRequired(request.markdownContent()));
        project.setDownloadUrl(normalizeNullable(request.downloadUrl()));
        project.setDownloadLabel(normalizeNullable(request.downloadLabel()));
        project.setWebVersionUrl(normalizeNullable(request.webVersionUrl()));
        project.setWebVersionLabel(normalizeNullable(request.webVersionLabel()));
        project.setStatus(request.status());
        project.setSortOrder(defaultSortOrder(request.sortOrder()));
        project.setCreatedBy(principal.getId());
        project.setUpdatedBy(principal.getId());

        guideProjectMapper.insert(project);
        return toAdminDetail(requireById(project.getId()));
    }

    @Transactional
    public GuideAdminDetailResponse update(Long id, GuideUpsertRequest request, AdminUserPrincipal principal) {
        GuideProject project = requireById(id);
        ensureSlugUnique(request.slug(), id);

        project.setSlug(normalizeRequired(request.slug()));
        project.setTitle(normalizeRequired(request.title()));
        project.setSubtitle(normalizeNullable(request.subtitle()));
        project.setDescription(normalizeRequired(request.description()));
        project.setLogoUrl(normalizeNullable(request.logoUrl()));
        project.setMarkdownContent(normalizeRequired(request.markdownContent()));
        project.setDownloadUrl(normalizeNullable(request.downloadUrl()));
        project.setDownloadLabel(normalizeNullable(request.downloadLabel()));
        project.setWebVersionUrl(normalizeNullable(request.webVersionUrl()));
        project.setWebVersionLabel(normalizeNullable(request.webVersionLabel()));
        project.setStatus(request.status());
        project.setSortOrder(defaultSortOrder(request.sortOrder()));
        project.setUpdatedBy(principal.getId());

        guideProjectMapper.update(project);
        return toAdminDetail(requireById(id));
    }

    private void ensureSlugUnique(String slug, Long excludeId) {
        if (guideProjectMapper.countBySlugExcludingId(normalizeRequired(slug), excludeId) > 0) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "SLUG_ALREADY_EXISTS", "slug 已存在");
        }
    }

    private GuideProject requireById(Long id) {
        GuideProject project = guideProjectMapper.findById(id);
        if (project == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "GUIDE_NOT_FOUND", "GUIDE 不存在");
        }
        return project;
    }

    private GuideAdminDetailResponse toAdminDetail(GuideProject project) {
        return new GuideAdminDetailResponse(
            project.getId(),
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
            project.getStatus(),
            project.getSortOrder(),
            project.getCreatedBy(),
            project.getUpdatedBy(),
            project.getCreatedAt(),
            project.getUpdatedAt()
        );
    }

    private String normalizeRequired(String value) {
        return value == null ? null : value.trim();
    }

    private String normalizeNullable(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private Integer defaultSortOrder(Integer sortOrder) {
        return sortOrder == null ? 0 : sortOrder;
    }
}
