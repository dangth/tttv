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
    id: 'school',
    title: 'Vòng Sơ khảo (Cấp Trường)',
    subtitle: 'Khởi động nền tảng',
    description:
      'Làm quen dạng bài nhận diện vần, thanh điệu, ghép từ đơn giản và giải câu đố quen thuộc cho học sinh Lớp 1.',
    questionCount: 15,
    timeLimitSeconds: 12 * 60,
    passPercentage: 60,
    difficultyLabel: 'Cơ bản',
    pdfReferenceNote: 'Tuyển chọn từ Bộ đề Lớp 1 · 2024–2025',
  },
  {
    id: 'district',
    title: 'Vòng Cấp Huyện',
    subtitle: 'Đề luyện chuẩn trọng tâm',
    description:
      'Đầy đủ các dạng câu hỏi sát đề thi: trắc nghiệm, chọn nhiều đáp án, điền âm vần, ghép cặp, xếp từ và ô chữ 5×5.',
    questionCount: 20,
    timeLimitSeconds: 15 * 60,
    passPercentage: 65,
    difficultyLabel: 'Trung bình',
    pdfReferenceNote: 'Theo Bộ 300 câu & Bộ 11 đề cô Hà Trang',
  },
  {
    id: 'province',
    title: 'Vòng Cấp Tỉnh',
    subtitle: 'Chinh phục Trạng Nguyên',
    description:
      'Tổng hợp câu hỏi nâng cao: phát hiện lỗi chính tả khó, đọc hiểu đoạn văn thơ, phân loại nhóm từ và sắp xếp câu.',
    questionCount: 25,
    timeLimitSeconds: 20 * 60,
    passPercentage: 70,
    difficultyLabel: 'Nâng cao',
    pdfReferenceNote: 'Câu hỏi chọn lọc độ khó cao',
  },
  {
    id: 'sprint',
    title: 'Thử thách Siêu tốc',
    subtitle: 'Phản xạ nhanh 5 phút',
    description:
      'Bộ 10 câu ngắn gọn giúp bé luyện tốc độ đọc đề, nhớ quy tắc chính tả và giữ phong độ mỗi ngày.',
    questionCount: 10,
    timeLimitSeconds: 5 * 60,
    passPercentage: 60,
    difficultyLabel: 'Tốc độ',
    pdfReferenceNote: 'Ôn luyện nhanh hằng ngày',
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
