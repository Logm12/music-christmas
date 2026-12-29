# Danh sách tệp âm thanh còn thiếu (Missing-Audio Manifest)

Cập nhật lúc: 2026-12-29T11:36:57.820Z
Tổng số bài hát duy nhất: 30
Đã có bản phát được cấp phép: 0
Chưa có bản phát: 30

## Cách bật phát nhạc (2 bước đơn giản)

1. Đặt các tệp MP3 được cấp phép vào thư mục `public/audio/` với đúng tên tệp `<id>.mp3` như bảng dưới đây (hoặc tải lên CDN/Storage riêng và đặt biến môi trường `AUTHORIZED_AUDIO_BASE_URL`).
2. Hoặc khai báo URL trực tiếp trong `src/server/catalog/authorized-audio.json` theo mẫu:

```json
{
  "sp-phai-lon-roi-orange": {
    "audioUrl": "https://your-authorized-storage.example/phai-lon-roi.mp3",
    "durationSeconds": 219
  }
}
```

> Lưu ý: Hệ thống không sử dụng bản xem trước 30 giây từ iTunes hoặc nguồn phát trái phép. Bài hát chưa có bản phát vẫn hiển thị đầy đủ thông tin, ảnh bìa và trạng thái "Chưa có bản phát".

## Danh sách chi tiết

| # | ID ổn định | Tên bài hát | Nghệ sĩ | Tên tệp mong đợi | Ảnh bìa |
|---|-----------|-------------|---------|------------------|---------|
| 1 | `sp-dua-em-ve-nha` | Đưa Em Về Nhà | Chưa rõ nghệ sĩ | `public/audio/sp-dua-em-ve-nha.mp3` | Fallback |
| 2 | `sp-thinh-vuong-viet-nam-sang-ngoi-buitruonglinh` | Thịnh Vượng Việt Nam Sáng Ngời | buitruonglinh | `public/audio/sp-thinh-vuong-viet-nam-sang-ngoi-buitruonglinh.mp3` | Có |
| 3 | `sp-phai-lon-roi-orange` | PHẢI LỚN RỒI | Orange | `public/audio/sp-phai-lon-roi-orange.mp3` | Có |
| 4 | `sp-who-knows-daniel-caesar` | Who Knows | Daniel Caesar | `public/audio/sp-who-knows-daniel-caesar.mp3` | Có |
| 5 | `sp-nhac-cua-hai-sam-hai-sam` | Nhạc của Hải Sâm | Hải Sâm | `public/audio/sp-nhac-cua-hai-sam-hai-sam.mp3` | Fallback |
| 6 | `sp-midnight-city-m83` | Midnight City | M83 | `public/audio/sp-midnight-city-m83.mp3` | Có |
| 7 | `sp-a-little-dream-of-me` | A Little Dream of Me | Chưa rõ nghệ sĩ | `public/audio/sp-a-little-dream-of-me.mp3` | Fallback |
| 8 | `sp-beo-dat-may-troi` | Bèo Dạt Mây Trôi | Chưa rõ nghệ sĩ | `public/audio/sp-beo-dat-may-troi.mp3` | Fallback |
| 9 | `sp-laviai-wxrdie` | LAVIAI | Wxrdie | `public/audio/sp-laviai-wxrdie.mp3` | Fallback |
| 10 | `sp-funk-criminal` | FUNK CRIMINAL | Chưa rõ nghệ sĩ | `public/audio/sp-funk-criminal.mp3` | Fallback |
| 11 | `sp-nguoi-tinh-mua-dong-ha-anh-tuan` | Người Tình Mùa Đông (Live Version) | Hà Anh Tuấn | `public/audio/sp-nguoi-tinh-mua-dong-ha-anh-tuan.mp3` | Có |
| 12 | `sp-thanh-tan-vuong-binh` | Thanh Tân | VƯƠNG BÌNH | `public/audio/sp-thanh-tan-vuong-binh.mp3` | Có |
| 13 | `sp-ruc-ro-cody-nam-vo` | RỰC RỠ (Theme Song From "Nghỉ Hè Sợ Nghỉ Hưu") | CODYNAMVO, 17 PRODUCTION | `public/audio/sp-ruc-ro-cody-nam-vo.mp3` | Có |
| 14 | `sp-hampstead-ariana-grande` | Hampstead | Ariana Grande | `public/audio/sp-hampstead-ariana-grande.mp3` | Có |
| 15 | `sp-neu-ngay-ay-soobin-hoang-son` | Nếu Ngày Ấy | SOOBIN | `public/audio/sp-neu-ngay-ay-soobin-hoang-son.mp3` | Có |
| 16 | `sp-close-to-you-carpenters` | (They Long To Be) Close To You | Carpenters | `public/audio/sp-close-to-you-carpenters.mp3` | Có |
| 17 | `sp-het-thuong-can-nho-duc-phuc` | Hết Thương Cạn Nhớ | Đức Phúc | `public/audio/sp-het-thuong-can-nho-duc-phuc.mp3` | Có |
| 18 | `sp-a-little-dream-of-me-cong-duong` | A Little Dream Of Me (From "Cảm Ơn Người Đã Thức Cùng Tôi" Original Soundtrack) | Công Dương, Nguyễn Lâm Thảo Tâm | `public/audio/sp-a-little-dream-of-me-cong-duong.mp3` | Có |
| 19 | `sp-mat-ket-noi-duong-domic` | Mất Kết Nối | Dương Domic | `public/audio/sp-mat-ket-noi-duong-domic.mp3` | Có |
| 20 | `sp-cho-anh-nhe-hoang-dung` | Chờ Anh Nhé (feat. Hoàng Rob) | Hoàng Dũng | `public/audio/sp-cho-anh-nhe-hoang-dung.mp3` | Có |
| 21 | `sp-cho-chut-thoi` | Chờ Chút Thôi | Chưa rõ nghệ sĩ | `public/audio/sp-cho-chut-thoi.mp3` | Fallback |
| 22 | `sp-moi-trau` | Mời Trầu | Chưa rõ nghệ sĩ | `public/audio/sp-moi-trau.mp3` | Fallback |
| 23 | `sp-untitled-2014-g-dragon` | Untitled, 2014 | G-DRAGON | `public/audio/sp-untitled-2014-g-dragon.mp3` | Có |
| 24 | `sp-chang-the-nao-tu-choi-mickey` | chẳng thể nào từ chối | MICKEY, Khoalee, DONAL | `public/audio/sp-chang-the-nao-tu-choi-mickey.mp3` | Có |
| 25 | `sp-tim-em-hngle` | Tìm Em (feat. Bảo Anh) | Hngle | `public/audio/sp-tim-em-hngle.mp3` | Có |
| 26 | `sp-she-will-be-loved-maroon-5` | She Will Be Loved | Maroon 5 | `public/audio/sp-she-will-be-loved-maroon-5.mp3` | Có |
| 27 | `sp-hay-trao-cho-em` | Hãy Trao Cho Em | Chưa rõ nghệ sĩ | `public/audio/sp-hay-trao-cho-em.mp3` | Fallback |
| 28 | `sp-xuong-rong` | Xương Rồng | Chưa rõ nghệ sĩ | `public/audio/sp-xuong-rong.mp3` | Fallback |
| 29 | `sp-coming-up-roses-harry-styles` | Coming Up Roses | Harry Styles | `public/audio/sp-coming-up-roses-harry-styles.mp3` | Có |
| 30 | `sp-du-bao-thoi-tiet-hom-nay-mua-grey-d` | dự báo thời tiết hôm nay mưa | GREY D | `public/audio/sp-du-bao-thoi-tiet-hom-nay-mua-grey-d.mp3` | Có |

