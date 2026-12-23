import type { ComponentType } from 'preact'
import type { GameKind, RoomView } from '../../shared/types.ts'
import { BombGame } from './bomb.tsx'
import { HuntGame } from './hunt.tsx'
import { RankGame } from './rank.tsx'
import { SketchGame } from './sketch.tsx'
import { SlackGame } from './slack.tsx'
import { SpyGame } from './spy.tsx'

interface Entry { kind: GameKind; name: string; sub: string; how: string; /** Hình, câu ngắn, giải thích thêm. */ rules: [string, string, string][]; Screen: ComponentType<{ v: RoomView; g: any }> }

/** Trang chủ, sảnh và phòng đều đọc danh sách này. Màu nền lấy từ lớp `<kind>-tint` và `<kind>-room`. */
export const GAMES: Entry[] = [
  { kind: 'spy', name: 'Ai Là Gián Điệp?', sub: 'Tả khéo, soi kỹ, sa thải đúng người.', how: 'Cả phòng chung một từ khóa, trừ một người. Tả một câu rồi bỏ phiếu sa thải kẻ đáng ngờ.', rules: [['👀', 'Xem từ của bạn', 'Cả phòng chung một từ. Gián điệp có từ khác hoặc giấy trắng.'], ['💬', 'Tả bằng một câu', 'Lần lượt từng người tả, đừng nói thẳng ra.'], ['👉', 'Bỏ phiếu sa thải', 'Cãi nhau trong khung chat rồi chọn người đáng ngờ.'], ['🏆', 'Bắt hết là dân thắng', 'Còn quá ít dân thì gián điệp thắng.']], Screen: SpyGame },
  { kind: 'sketch', name: 'Tam Sao Thất Bản', sub: 'Vẽ càng xấu càng vui.', how: 'Người viết, người vẽ, người đoán. Cuối ván mở cuộn phim xem câu chuyện méo tới đâu.', rules: [['✍️', 'Viết một câu thật lạ', 'Càng khó vẽ càng vui.'], ['🎨', 'Vẽ câu của người khác', 'Rồi tranh chuyển cho người kế để đoán.'], ['🎬', 'Xem phim', 'Cả phòng cùng xem câu chuyện méo tới đâu.']], Screen: SketchGame },
  { kind: 'rank', name: 'Xếp Hạng Ngầm', sub: 'Chung phe, cãi nhau để xếp cho đúng.', how: 'Mỗi người giữ một số bí mật và viết một ví dụ đúng tầm. Cả phòng cùng xếp từ bé đến lớn.', rules: [['🔢', 'Xem số bí mật', 'Từ 1 đến 100, chỉ mình bạn biết.'], ['✍️', 'Viết ví dụ hợp với số', 'Theo đề bài, không ghi con số ra.'], ['↕️', 'Cùng xếp thẻ từ bé đến lớn', 'Bàn với nhau rồi bấm chốt.'], ['🏆', 'Đúng hết là cả nhóm thắng', 'Thẻ đỏ là thẻ nằm sai chỗ.']], Screen: RankGame },
  { kind: 'bomb', name: 'Bom Chữ Tích Tắc', sub: 'Tay nhanh hơn não.', how: 'Bom hiện vài chữ cái. Gõ ngay một từ có chứa chúng để đẩy bom sang người kế.', rules: [['💣', 'Bom tới tay ai, người đó gõ', 'Một từ tiếng Việt có chứa mấy chữ trên bom.'], ['✅', 'Không cần khớp dấu', 'AN có trong cả bàn lẫn cân. Đúng chính tả, chưa ai dùng, tối đa 4 tiếng.'], ['💔', 'Hết giờ là nổ', 'Mất 1 tim. Hết tim là bị loại.'], ['🏆', 'Người cuối cùng thắng', 'Còn tim là còn cơ hội.']], Screen: BombGame },
  { kind: 'slack', name: 'Giả Vờ Làm Việc', sub: 'Lướt web, thả tay trước khi sếp quay lại.', how: 'Giữ tay để lướt, thả tay để ra bảng tính. Ho một tiếng là sếp quay lại nhìn cả phòng.', rules: [['📱', 'Giữ để lướt web', 'Giữ phím Space, hoặc giữ tay trên màn hình máy tính.'], ['🚨', 'Đèn vàng, đèn đỏ: thả ra!', 'Vàng là có tiếng bước chân, đỏ là sếp đang nhìn.'], ['🥶', 'Bị tóm là đứng hình', 'Mất 30% số đã lướt và chờ 3 giây.'], ['😷', 'Ho để hại đồng nghiệp', 'Bấm nút ho hoặc phím H, sếp quay lại ngay.'], ['🏆', 'Đầy 100% trước là thắng', 'Hết giờ thì ai lướt nhiều nhất thắng.']], Screen: SlackGame },
  { kind: 'hunt', name: 'Sếp Đi Săn', sub: 'Sửa máy chấm công, chạy thoát thang máy.', how: 'Một người làm sếp đi bắt. Nhân viên sửa máy, cứu nhau khỏi phòng họp rồi cùng trốn về.', rules: [['🏃', 'Đi bằng WASD hoặc mũi tên', 'Trên điện thoại thì kéo tay trên bản đồ.'], ['🔧', 'Nhân viên sửa máy', 'Theo mũi tên tới ô vàng, giữ Space.'], ['🙈', 'Sếp tới thì trốn', 'Bấm Space để chui gầm bàn, bấm máy in để dụ sếp đi chỗ khác.'], ['🔓', 'Cứu người bị nhốt', 'Tới cửa đỏ, giữ Space.'], ['🛗', 'Vào thang máy là thoát', 'Sửa đủ máy rồi vào, bấm Space đóng cửa. Nửa số nhân viên thoát là thắng.']], Screen: HuntGame },
]
