import type { ExamRound, TopicInfo } from '../types';

export const PDF_RESOURCES = {
  questionsPdf: '/assets/aistudio/CH-TNTV-K1._2024-2025._E___682123de.pdf',
  answersPdf: '/assets/aistudio/CH-TNTV-K1._2024-2025._A_P_A_N_c9c79f2e.pdf',
  haTrangQuestionsPdf:
    '/assets/aistudio/TNTV1-_O_N_CA__P_HUYE__N_-PHA__N__E__-co__ha__trang_4c9e44a0.pdf',
  haTrangAnswersPdf:
    '/assets/aistudio/TNTV1-_O_N_CA__P_HUYE__N_-PHA__N__A_P-co__ha__trang_ca789faa.pdf',
};

export const EXAM_ROUNDS: ExamRound[] = [
  {
    id: 'free',
    orderNumber: 'Vòng 1',
    stage: 'warmup',
    title: 'Vòng Tự do',
    subtitle: 'Làm quen thao tác & đề thi',
    scopeLabel: 'Đầu kỳ I',
    description:
      'Bám sát bài học đầu kỳ theo tuần, giúp học sinh làm quen thao tác chuột, gõ phím và nhịp làm bài 30 câu trong 30 phút.',
    questionCount: 30,
    pointsPerQuestion: 10,
    timeLimitSeconds: 30 * 60,
    passPercentage: 60,
    difficultyLabel: 'Khởi động',
    pdfReferenceNote: 'Đề sinh riêng từ kho 357 câu hỏi Tiếng Việt',
  },
  {
    id: 'qualifier',
    orderNumber: 'Vòng 2–6',
    stage: 'warmup',
    title: 'Vòng Điều kiện',
    subtitle: 'Ôn luyện tích lũy theo tuần',
    scopeLabel: 'Các tuần đầu kỳ I',
    description:
      'Tăng nhẹ độ khó theo tiến độ tuần học trên lớp, rèn vững kỹ năng nhận diện âm vần, chính tả cơ bản và chọn từ có sẵn.',
    questionCount: 30,
    pointsPerQuestion: 10,
    timeLimitSeconds: 30 * 60,
    passPercentage: 60,
    difficultyLabel: 'Cơ bản',
    pdfReferenceNote: 'Đủ 6 dạng tương tác chuẩn Trạng Nguyên Education',
  },
  {
    id: 'school',
    orderNumber: 'Vòng 7',
    stage: 'official',
    title: 'Sơ khảo (Cấp Trường)',
    subtitle: 'Vòng thi chính thức thứ nhất',
    scopeLabel: 'Kiến thức học kỳ I',
    description:
      'Mở rộng phạm vi học kỳ I, tăng câu hỏi phân biệt chính tả dễ nhầm, từ loại, ghép cặp hai vế và thành ngữ quen thuộc.',
    questionCount: 30,
    pointsPerQuestion: 10,
    timeLimitSeconds: 30 * 60,
    passPercentage: 65,
    difficultyLabel: 'Trung bình',
    pdfReferenceNote: 'Theo thể lệ chính thức: 30 câu · 10 điểm/câu · 30 phút',
  },
  {
    id: 'district',
    orderNumber: 'Vòng 8',
    stage: 'official',
    title: 'Thi Hương (Cấp Quận/Huyện)',
    subtitle: 'Cấp xã/phường/quận/huyện',
    scopeLabel: 'Mở rộng học kỳ I',
    description:
      'Tập trung phân biệt chính tả khó, biện pháp tu từ, ca dao tục ngữ, sắp xếp câu và phân loại nhóm từ theo chủ điểm.',
    questionCount: 30,
    pointsPerQuestion: 10,
    timeLimitSeconds: 30 * 60,
    passPercentage: 70,
    difficultyLabel: 'Khá',
    pdfReferenceNote: 'Bộ đề chuẩn Thi Hương · 300 điểm tối đa',
  },
  {
    id: 'province',
    orderNumber: 'Vòng 9',
    stage: 'official',
    title: 'Thi Hội (Cấp Tỉnh/Thành Phố)',
    subtitle: 'Chinh phục vòng cấp tỉnh',
    scopeLabel: 'Phạm vi tổng hợp',
    description:
      'Độ khó nâng cao với câu hỏi đọc hiểu sâu, ô chữ mở rộng và câu hỏi tích hợp âm thanh (nghe hiểu đọc thơ, câu đố).',
    questionCount: 30,
    pointsPerQuestion: 10,
    timeLimitSeconds: 30 * 60,
    passPercentage: 70,
    difficultyLabel: 'Nâng cao',
    pdfReferenceNote: 'Tích hợp câu hỏi nghe hiểu âm thanh (Audio)',
    hasAudio: true,
  },
  {
    id: 'national',
    orderNumber: 'Vòng 10',
    stage: 'official',
    title: 'Thi Đình (Cấp Quốc Gia)',
    subtitle: 'Đỉnh cao Trạng Nguyên Tiếng Việt',
    scopeLabel: 'Không vượt quá tuần 30',
    description:
      'Chặng thi cao nhất với phạm vi rộng đến tuần 30, tăng cường câu hỏi khó, nghe hiểu âm thanh và suy luận nhanh.',
    questionCount: 30,
    pointsPerQuestion: 10,
    timeLimitSeconds: 30 * 60,
    passPercentage: 75,
    difficultyLabel: 'Xuất sắc',
    pdfReferenceNote: 'Tích hợp câu hỏi nghe hiểu âm thanh (Audio)',
    hasAudio: true,
  },
];

export const TOPICS: TopicInfo[] = [
  {
    id: 'phonics',
    title: 'Vần & Thanh điệu',
    shortTitle: 'Vần & Thanh',
    description: 'Nhận diện vần chung, đếm tiếng chứa vần trong thơ và phân biệt các dấu thanh.',
  },
  {
    id: 'spelling',
    title: 'Chính tả & Âm đầu',
    shortTitle: 'Chính tả',
    description: 'Phân biệt c/k, g/gh, ng/ngh, l/n, r/d/gi, ch/tr, ph/qu và tìm từ viết sai chính tả.',
  },
  {
    id: 'matching',
    title: 'Ghép từ & Sắp xếp',
    shortTitle: 'Ghép & Xếp',
    description: 'Ghép hai vế thành từ/câu đúng, sắp xếp chữ cái, từ ngữ và tên theo bảng chữ cái.',
  },
  {
    id: 'wordsearch',
    title: 'Ô chữ & Phân loại',
    shortTitle: 'Ô chữ & Nhóm',
    description: 'Tìm số lượng từ ẩn trong lưới ô chữ 5×5, 5×7 và xếp từ ngữ vào đúng nhóm chủ đề.',
  },
  {
    id: 'reading',
    title: 'Đọc hiểu, Câu đố & Thành ngữ',
    shortTitle: 'Đọc hiểu',
    description: 'Hoàn thành thành ngữ, tục ngữ, giải câu đố dân gian và trả lời câu hỏi đọc hiểu.',
  },
];

export function getRoundById(roundId: string): ExamRound | undefined {
  return EXAM_ROUNDS.find((r) => r.id === roundId);
}

export function getTopicById(topicId: string): TopicInfo | undefined {
  return TOPICS.find((t) => t.id === topicId);
}
