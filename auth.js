const LS_USERS_KEY = 'quiz_users_v1';
const LS_QUIZZES_KEY = 'quiz_quizzes_v1';
const LS_ATTEMPTS_KEY = 'quiz_attempts_v1';
const LS_CURRENT_USER = 'quiz_current_user_v1';

function loadUsers(){
  return JSON.parse(localStorage.getItem(LS_USERS_KEY) || '[]');
}
function saveUsers(u){ localStorage.setItem(LS_USERS_KEY, JSON.stringify(u)); }

function loadQuizzes(){ return JSON.parse(localStorage.getItem(LS_QUIZZES_KEY) || '[]'); }
function saveQuizzes(q){ localStorage.setItem(LS_QUIZZES_KEY, JSON.stringify(q)); }

function loadAttempts(){ return JSON.parse(localStorage.getItem(LS_ATTEMPTS_KEY) || '[]'); }
function saveAttempts(a){ localStorage.setItem(LS_ATTEMPTS_KEY, JSON.stringify(a)); }

function setCurrentUser(user){
  localStorage.setItem(LS_CURRENT_USER, JSON.stringify(user));
}
function getCurrentUser(){ 
  return JSON.parse(localStorage.getItem(LS_CURRENT_USER) || 'null'); 
}

function logout(){
  localStorage.removeItem(LS_CURRENT_USER);
  window.location = 'index.html';
}

function registerUser({role, fullName, email, username, studentId, password}){
  const users = loadUsers();
  if(users.find(u=>u.username===username)) throw new Error('Username already exists');
  if(users.find(u=>u.email===email)) throw new Error('Email already used');

  const user = {
    id: Date.now(),
    role, 
    fullName, 
    email, 
    username, 
    studentId: studentId || null, 
    password,
    avatar: null 
  };

  users.push(user);
  saveUsers(users);
  return user;
}

function loginUser({role, username, studentId, password}){
  const users = loadUsers();

  const user = users.find(u => 
    u.role === role &&
    u.username === username &&
    u.password === password &&
    (role !== 'student' || u.studentId === studentId)
  );

  if(!user) throw new Error('Invalid credentials');

  const userToSave = users.find(u => u.id === user.id); 

  setCurrentUser(userToSave); 

  if(user.role === "student"){
    window.location.href = "student_dashboard.html";
  } else {
    window.location.href = "teacher_dashboard.html";
  }

  return user;
}
