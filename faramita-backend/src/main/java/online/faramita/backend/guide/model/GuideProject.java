package online.faramita.backend.guide.model;

import online.faramita.backend.common.enums.GuideStatus;

import java.time.LocalDateTime;

public class GuideProject {

    private Long id;
    private String slug;
    private String title;
    private String subtitle;
    private String description;
    private String logoUrl;
    private String markdownContent;
    private String mainActionType;
    private String mainExternalUrl;
    private Long mainFileId;
    private String mainLinkLabel;
    private String secondaryActionType;
    private String secondaryExternalUrl;
    private Long secondaryFileId;
    private String secondaryLinkLabel;
    private String downloadUrl;
    private String downloadLabel;
    private String webVersionUrl;
    private String webVersionLabel;
    private GuideStatus status;
    private Integer sortOrder;
    private Long createdBy;
    private Long updatedBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getSlug() {
        return slug;
    }

    public void setSlug(String slug) {
        this.slug = slug;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getSubtitle() {
        return subtitle;
    }

    public void setSubtitle(String subtitle) {
        this.subtitle = subtitle;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getLogoUrl() {
        return logoUrl;
    }

    public void setLogoUrl(String logoUrl) {
        this.logoUrl = logoUrl;
    }

    public String getMarkdownContent() {
        return markdownContent;
    }

    public void setMarkdownContent(String markdownContent) {
        this.markdownContent = markdownContent;
    }

    public String getMainActionType() {
        return mainActionType;
    }

    public void setMainActionType(String mainActionType) {
        this.mainActionType = mainActionType;
    }

    public String getMainExternalUrl() {
        return mainExternalUrl;
    }

    public void setMainExternalUrl(String mainExternalUrl) {
        this.mainExternalUrl = mainExternalUrl;
    }

    public Long getMainFileId() {
        return mainFileId;
    }

    public void setMainFileId(Long mainFileId) {
        this.mainFileId = mainFileId;
    }

    public String getMainLinkLabel() {
        return mainLinkLabel;
    }

    public void setMainLinkLabel(String mainLinkLabel) {
        this.mainLinkLabel = mainLinkLabel;
    }

    public String getSecondaryActionType() {
        return secondaryActionType;
    }

    public void setSecondaryActionType(String secondaryActionType) {
        this.secondaryActionType = secondaryActionType;
    }

    public String getSecondaryExternalUrl() {
        return secondaryExternalUrl;
    }

    public void setSecondaryExternalUrl(String secondaryExternalUrl) {
        this.secondaryExternalUrl = secondaryExternalUrl;
    }

    public Long getSecondaryFileId() {
        return secondaryFileId;
    }

    public void setSecondaryFileId(Long secondaryFileId) {
        this.secondaryFileId = secondaryFileId;
    }

    public String getSecondaryLinkLabel() {
        return secondaryLinkLabel;
    }

    public void setSecondaryLinkLabel(String secondaryLinkLabel) {
        this.secondaryLinkLabel = secondaryLinkLabel;
    }

    public String getDownloadUrl() {
        return downloadUrl;
    }

    public void setDownloadUrl(String downloadUrl) {
        this.downloadUrl = downloadUrl;
    }

    public String getDownloadLabel() {
        return downloadLabel;
    }

    public void setDownloadLabel(String downloadLabel) {
        this.downloadLabel = downloadLabel;
    }

    public String getWebVersionUrl() {
        return webVersionUrl;
    }

    public void setWebVersionUrl(String webVersionUrl) {
        this.webVersionUrl = webVersionUrl;
    }

    public String getWebVersionLabel() {
        return webVersionLabel;
    }

    public void setWebVersionLabel(String webVersionLabel) {
        this.webVersionLabel = webVersionLabel;
    }

    public GuideStatus getStatus() {
        return status;
    }

    public void setStatus(GuideStatus status) {
        this.status = status;
    }

    public Integer getSortOrder() {
        return sortOrder;
    }

    public void setSortOrder(Integer sortOrder) {
        this.sortOrder = sortOrder;
    }

    public Long getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(Long createdBy) {
        this.createdBy = createdBy;
    }

    public Long getUpdatedBy() {
        return updatedBy;
    }

    public void setUpdatedBy(Long updatedBy) {
        this.updatedBy = updatedBy;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
