package cn.nobeta.backend.media.service;

import cn.nobeta.backend.auth.security.AdminUserPrincipal;
import cn.nobeta.backend.common.exception.BusinessException;
import cn.nobeta.backend.config.UploadProperties;
import cn.nobeta.backend.media.controller.AdminGalleryImageController;
import cn.nobeta.backend.media.controller.PublicGalleryController;
import cn.nobeta.backend.media.dto.GalleryImageMetadataRequest;
import cn.nobeta.backend.media.mapper.GalleryImageMapper;
import cn.nobeta.backend.media.model.GalleryImage;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;

import java.nio.file.Path;
import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class GalleryImageServiceTest {
    private final GalleryImageMapper mapper = mock(GalleryImageMapper.class);
    private final GalleryImageService service = new GalleryImageService(mapper, null, null);

    @Test
    void uploadsStayUnlistedButReturnTheOriginalDirectLink() {
        MediaStorageService storage = mock(MediaStorageService.class);
        var imageService = new GalleryImageService(mapper, storage, new UploadProperties());
        var principal = new AdminUserPrincipal(17L, "admin", "", "Admin", true);
        var file = new MockMultipartFile("file", "lake.webp", "image/webp", new byte[]{1});
        when(storage.save(file, ".webp")).thenReturn(
            new MediaStorageService.StoredObject("2026/12/lake.webp", Path.of("lake.webp"), 1L)
        );
        when(mapper.insert(any())).thenAnswer(call -> {
            call.getArgument(0, GalleryImage.class).setId(43L);
            return 1;
        });

        var result = imageService.upload(file, null, null, principal);

        var saved = ArgumentCaptor.forClass(GalleryImage.class);
        verify(mapper).insert(saved.capture());
        assertFalse(saved.getValue().isShown());
        assertEquals(0, saved.getValue().getWidth());
        assertEquals(0, saved.getValue().getHeight());
        assertEquals(43L, result.id());
        assertEquals("/i/2026/12/lake.webp", result.downloadUrl());
    }

    @Test
    void uploadCanPublishImmediatelyInTheOriginalInsert() {
        MediaStorageService storage = mock(MediaStorageService.class);
        var imageService = new GalleryImageService(mapper, storage, new UploadProperties());
        var admin = new AdminGalleryImageController(imageService);
        var principal = new AdminUserPrincipal(17L, "admin", "", "Admin", true);
        var file = new MockMultipartFile("file", "lake.webp", "image/webp", new byte[]{1});
        when(storage.save(file, ".webp")).thenReturn(
            new MediaStorageService.StoredObject("2026/12/lake.webp", Path.of("lake.webp"), 1L)
        );

        admin.upload(file, 320, 180, true, principal);

        verify(mapper).insert(argThat(image -> image.isShown() && image.getUploadedBy() == 17L));
        verifyNoMoreInteractions(mapper);
    }

    @Test
    void publicImageLoadsOnePublishedWorkWithTagsAndOriginalLink() {
        GalleryImage image = new GalleryImage();
        image.setId(42L);
        image.setShown(true);
        image.setOriginalFilename("lake.webp");
        image.setDisplayName("月湖");
        image.setStorageKey("gallery/2026/12/lake.webp");
        image.setTags(List.of("湖", "夜景"));
        when(mapper.findPublicById(42L)).thenReturn(image);

        var result = new PublicGalleryController(service).galleryImage(42L).data();

        assertEquals(42L, result.id());
        assertTrue(result.shown());
        assertEquals("月湖", result.displayName());
        assertEquals("/i/2026/12/lake.webp", result.downloadUrl());
        assertEquals(image.getTags(), result.tags());
        verify(mapper).findPublicById(42L);
        verifyNoMoreInteractions(mapper);
    }

    @Test
    void hiddenAndMissingImagesHaveTheSamePublicError() {
        var hidden = new GalleryImage();
        hidden.setShown(false);
        when(mapper.findPublicById(11L)).thenReturn(hidden);
        var controller = new PublicGalleryController(service);
        for (long id : List.of(11L, 12L)) {
            var error = assertThrows(BusinessException.class, () -> controller.galleryImage(id));
            assertEquals(HttpStatus.NOT_FOUND, error.getStatus());
            assertEquals("IMAGE_NOT_FOUND", error.getCode());
            assertEquals("图片不存在", error.getMessage());
        }
        verify(mapper, never()).findById(any());
    }

    @Test
    void publicListOnlyRequestsShownImagesAndUsesLastReturnedIdAsCursor() {
        GalleryImage first = new GalleryImage();
        first.setId(14L);
        first.setOriginalFilename("lake.webp");
        first.setShown(true);
        first.setTags(List.of("夜景", "湖"));
        when(mapper.findPage(4L, 2, "夜", "湖", "title", true))
            .thenReturn(List.of(first, new GalleryImage()));
        when(mapper.findTags(false)).thenReturn(List.of("夜景", "湖"));

        PublicGalleryController publicApi = new PublicGalleryController(service);
        var page = publicApi.galleryImages(4L, 1, " 夜 ", " 湖 ", "title").data();

        assertTrue(page.hasMore());
        assertEquals(14L, page.nextCursor());
        assertEquals(1, page.items().size());
        assertEquals("lake.webp", page.items().getFirst().displayName());
        assertEquals(first.getTags(), page.items().getFirst().tags());
        assertTrue(page.items().getFirst().shown());
        assertEquals(first.getTags(), publicApi.tags().data());
    }

    @Test
    void adminCanFindHiddenImagesAndAllTags() {
        AdminGalleryImageController admin = new AdminGalleryImageController(service);
        when(mapper.findPage(null, 49, null, null, "oldest", false)).thenReturn(List.of());
        when(mapper.findTags(true)).thenReturn(List.of("未展出"));

        var empty = admin.list(null, 100, "  ", null, "oldest", false).data();

        assertFalse(empty.hasMore());
        assertNull(empty.nextCursor());
        verify(mapper).findPage(null, 49, null, null, "oldest", false);
        assertEquals(List.of("未展出"), admin.tags().data());
    }

    @Test
    void renameDoesNotClearTagsOrChangeVisibility() {
        when(mapper.updateMetadata(7L, "湖", null)).thenReturn(1);
        service.updateMetadata(7L, new GalleryImageMetadataRequest(" 湖 ", null, null));

        verify(mapper).updateMetadata(7L, "湖", null);
        verifyNoMoreInteractions(mapper);
    }

    @Test
    void metadataEditsReplaceTagsInInputOrderAndCanClearThem() {
        when(mapper.updateMetadata(7L, "湖", false)).thenReturn(1);
        service.updateMetadata(7L, new GalleryImageMetadataRequest("湖", List.of(" 风 ", "夜", "风"), false));
        service.updateMetadata(7L, new GalleryImageMetadataRequest("湖", List.of(), false));

        verify(mapper, times(2)).deleteTags(7L);
        verify(mapper).insertTags(7L, List.of("风", "夜"));
        verify(mapper, never()).insertTags(7L, List.of());
    }

    @Test
    void invalidInputFailsBeforeWriting() {
        for (var tags : List.of(List.of(" "), List.of("a".repeat(65)), Collections.nCopies(33, "湖"))) {
            assertThrows(BusinessException.class,
                () -> service.updateMetadata(2L, new GalleryImageMetadataRequest("湖", tags, true)));
        }
        assertThrows(BusinessException.class,
            () -> service.updateMetadata(2L, new GalleryImageMetadataRequest(" ", List.of(), true)));
        assertThrows(BusinessException.class,
            () -> service.list(null, 8, null, null, "unsupported", true));
        verifyNoInteractions(mapper);
    }

    @Test
    void missingImageCannotReceiveTags() {
        assertThrows(BusinessException.class,
            () -> service.updateMetadata(9L, new GalleryImageMetadataRequest("湖", List.of("月色"), true)));
        verify(mapper, never()).deleteTags(9L);
    }
}
