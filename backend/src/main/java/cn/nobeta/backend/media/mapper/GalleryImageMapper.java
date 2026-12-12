package cn.nobeta.backend.media.mapper;

import cn.nobeta.backend.media.model.GalleryImage;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface GalleryImageMapper {

    List<GalleryImage> findPage(
        @Param("cursor") Long cursor,
        @Param("limit") int limit,
        @Param("q") String q,
        @Param("tag") String tag,
        @Param("sort") String sort,
        @Param("shown") Boolean shown
    );

    List<String> findTags(@Param("includeHidden") boolean includeHidden);

    GalleryImage findPublicById(@Param("id") Long id);

    GalleryImage findById(@Param("id") Long id);

    int insert(GalleryImage galleryImage);

    int deleteById(@Param("id") Long id);

    int updateMetadata(
        @Param("id") Long id,
        @Param("displayName") String displayName,
        @Param("shown") Boolean shown
    );

    int deleteTags(@Param("id") Long id);

    int insertTags(@Param("id") Long id, @Param("tags") List<String> tags);
}
