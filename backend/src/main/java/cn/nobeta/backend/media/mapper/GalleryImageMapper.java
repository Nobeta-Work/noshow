package cn.nobeta.backend.media.mapper;

import cn.nobeta.backend.media.model.GalleryImage;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface GalleryImageMapper {

    List<GalleryImage> findPage(@Param("beforeId") Long beforeId, @Param("limit") int limit);

    GalleryImage findById(@Param("id") Long id);

    int insert(GalleryImage galleryImage);

    int deleteById(@Param("id") Long id);

    int updateDisplayName(@Param("id") Long id, @Param("displayName") String displayName);
}
