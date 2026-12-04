import AdminUsersPage from './pages/admin/AdminUsersPage.jsx';
import OpenExamsPage from './pages/OpenExamsPage.jsx';
import ExamFormPage from './pages/ExamFormPage.jsx';
import ExamListPage from './pages/ExamListPage.jsx';
import ExamResultsPage from './pages/ExamResultsPage.jsx';
import AdminSubjectsPage from './pages/admin/AdminSubjectsPage.jsx';
import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import RequireRole from './components/RequireRole.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import QuestionListPage from './pages/QuestionListPage.jsx';
import QuestionFormPage from './pages/QuestionFormPage.jsx';
import QuestionImportPage from './pages/QuestionImportPage.jsx';
import AttemptHistoryPage from './pages/AttemptHistoryPage.jsx';
import JoinExamPage from './pages/JoinExamPage.jsx';
import TakeExamPage from './pages/TakeExamPage.jsx';
import AttemptResultPage from './pages/AttemptResultPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

// Các thành viên khác thêm route của mình vào trong <Route element={<Layout />}>
const App = () => (
  <Routes>
    <Route element={<Layout />}>
      <Route index element={<HomePage />} />
      <Route path="login" element={<LoginPage />} />
      <Route path="register" element={<RegisterPage />} />

      <Route element={<RequireRole roles={['lecturer', 'admin']} />}>
        <Route path="questions">
          <Route index element={<QuestionListPage />} />
          <Route path="new" element={<QuestionFormPage />} />
          <Route path="import" element={<QuestionImportPage />} />
          <Route path=":id/edit" element={<QuestionFormPage />} />
        </Route>
      </Route>

      <Route element={<RequireRole roles={['student']} />}>
        <Route path="attempts" element={<AttemptHistoryPage />} />
        <Route path="open-exams" element={<OpenExamsPage />} />
        <Route path="join-exam" element={<JoinExamPage />} />
        <Route path="exams/:examId/take" element={<TakeExamPage />} />
        <Route path="attempts/:id/take" element={<TakeExamPage />} />
        <Route path="attempts/:id/result" element={<AttemptResultPage />} />
      </Route>

      <Route element={<RequireRole roles={['admin']} />}>                
        <Route path="admin/subjects" element={<AdminSubjectsPage />} />  
        <Route path="admin/users" element={<AdminUsersPage />} />
      </Route> 
      <Route element={<RequireRole roles={['lecturer']} />}>
        <Route path="exams" element={<ExamListPage />} />
        <Route path="exams/new" element={<ExamFormPage />} />
        <Route path="exams/:id/edit" element={<ExamFormPage />} />
        <Route path="exams/:id/results" element={<ExamResultsPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
      
    </Route>
  </Routes>
);

export default App;