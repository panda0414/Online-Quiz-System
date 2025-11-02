document.addEventListener('DOMContentLoaded', ()=>{
  const user = getCurrentUser();
  if(!user || user.role !== 'student'){ window.location='index.html'; return; }

  const nameEl = document.getElementById('s-name');
  const emailEl = document.getElementById('s-email');
  const sidEl = document.getElementById('s-id');
  const welcomeEl = document.getElementById('s-name-welcome');
  const attemptedList = document.getElementById('attempted-list');
  const activeList = document.getElementById('active-list');
  const quizContainer = document.getElementById('quiz-container'); // NEW CONTAINER
  const logoutBtnLeft = document.getElementById('btn-logout-left');
  const avatarImg = document.getElementById('s-avatar');
  const avatarInput = document.getElementById('avatar-input');
  
  let currentQuiz = null;
  let timerInterval = null;

  if(user.avatar){ avatarImg.src = user.avatar; }

  avatarInput.addEventListener('change', (e)=>{
    const file = e.target.files[0];
    if(file){
      const reader = new FileReader();
      reader.onload = function(ev){
          const newAvatar = ev.target.result;
          avatarImg.src = newAvatar;
          
          user.avatar = newAvatar;
          setCurrentUser(user);  
          
          let allUsers = loadUsers();
          const index = allUsers.findIndex(u => u.id === user.id);
          if (index !== -1) {
              allUsers[index].avatar = newAvatar;
              saveUsers(allUsers); 
          }
      }
      reader.readAsDataURL(file);
    }
  });

  nameEl.textContent = user.fullName;
  emailEl.textContent = user.email;
  sidEl.textContent = user.studentId || '—';
  welcomeEl.textContent = ` ${user.fullName}`;
  logoutBtnLeft.addEventListener('click', logout);

  function startTimer(duration) {
      let time = duration;
      const timerEl = document.getElementById('quiz-timer');
      
      clearInterval(timerInterval);
      
      timerInterval = setInterval(() => {
          time--;
          const minutes = Math.floor(time / 60);
          const seconds = time % 60;
          
          if (timerEl) {
              timerEl.textContent = `Time Left: ${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
          }

          if (time <= 0) {
              clearInterval(timerInterval);
              alert("Time's up! Submitting your answers.");
              submitQuiz(); // Auto submit
          }
      }, 1000);
  }

  function renderQuizQuestions(quiz) {
      let html = `<h3 style="margin-bottom: 15px;">${quiz.title}</h3>`;
      
      if(quiz.timer > 0){
          const minutes = Math.floor(quiz.timer / 60);
          const seconds = quiz.timer % 60;
          html += `<div id="quiz-timer" style="font-size:1.2em; font-weight:bold; color:red; margin-bottom:20px; padding: 10px; border: 1px dashed red;">
                      Time Left: ${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}
                  </div>`;
      }
      
      html += '<form id="quiz-form">';
      
      quiz.questions.forEach((q, index) => {
          const qNum = index + 1;
          html += `<div class="question-box card mt">`;
          html += `<h4>${qNum}. ${q.question}</h4>`;
          
          if (q.type === 'multiple-choice') {
              q.choices.forEach((choice, cIndex) => {
                  html += `<div style="margin-left:15px; margin-bottom:5px;">
                              <input type="radio" id="q${qNum}c${cIndex}" name="q${qNum}" value="${choice.trim()}" required>
                              <label for="q${qNum}c${cIndex}">${choice}</label>
                           </div>`;
              });
          } else if (q.type === 'true-false') {
              html += `<div style="margin-left:15px;">
                          <input type="radio" id="q${qNum}t" name="q${qNum}" value="True" required>
                          <label for="q${qNum}t">True</label>
                      </div>
                      <div style="margin-left:15px; margin-bottom:5px;">
                          <input type="radio" id="q${qNum}f" name="q${qNum}" value="False">
                          <label for="q${qNum}f">False</label>
                      </div>`;
          } else if (q.type === 'identification' || q.type === 'essay') {
              html += `<input type="text" name="q${qNum}" placeholder="Enter your answer" class="form-control" style="width:100%; padding:8px; margin-top:5px;" ${q.type === 'identification' ? 'required' : ''}>`;
          }
          
          html += `</div>`;
      });
      
      html += '</form>';

      html += `<div style="margin-top:20px" class="row">
                  <button id="submit-quiz-btn-inline" class="btn">Submit Quiz</button>
                  <button id="cancel-quiz-btn-inline" class="btn ghost">Cancel</button>
              </div>`;
              
      quizContainer.innerHTML = html;
      
      document.getElementById('submit-quiz-btn-inline').addEventListener('click', submitQuiz);
      document.getElementById('cancel-quiz-btn-inline').addEventListener('click', cancelQuiz);

      // Start timer after rendering
      if (quiz.timer > 0) {
          startTimer(quiz.timer);
      }
  }

  function renderPasswordForm(quiz) {
      quizContainer.innerHTML = `
          <div id="pass-form-inline">
              <h4 style="margin-bottom:10px;">Enter password for: ${quiz.title}</h4>
              <div class="form-row">
                  <input id="quiz-password-input-inline" type="password" placeholder="Password (if any)">
              </div>
              <div class="row" style="margin-top: 10px;">
                  <button id="pass-confirm-inline" class="btn small">Confirm</button>
                  <button id="pass-cancel-inline" class="btn ghost small">Cancel</button>
              </div>
          </div>
      `;

      document.getElementById('pass-confirm-inline').addEventListener('click', () => {
          const enteredPassword = document.getElementById('quiz-password-input-inline').value.trim();

          if (quiz.password && quiz.password !== enteredPassword) {
              alert('Incorrect password.');
              return;
          }
          
          renderQuizQuestions(quiz);
      });

      document.getElementById('pass-cancel-inline').addEventListener('click', cancelQuiz);
  }

  function cancelQuiz() {
      clearInterval(timerInterval);
      currentQuiz = null;
      quizContainer.innerHTML = '';
  }

  function submitQuiz() {
      const quizForm = document.getElementById('quiz-form');
      if (!quizForm || !currentQuiz) return;

      if (!confirm("Are you sure you want to submit the quiz?")) {
          return;
      }

      let score = 0;
      const totalPossible = currentQuiz.questions.length;
      const studentAnswers = [];

      currentQuiz.questions.forEach((q, index) => {
          const qNum = index + 1;
          let studentAnswer = '';
          let isCorrect = false;

          if (q.type === 'multiple-choice' || q.type === 'true-false') {
              const selected = quizForm.querySelector(`input[name="q${qNum}"]:checked`);
              studentAnswer = selected ? selected.value.trim() : '';
              
              if (selected && q.answer && studentAnswer.toLowerCase() === q.answer.trim().toLowerCase()) {
                  score++;
                  isCorrect = true;
              }
          } else if (q.type === 'identification' || q.type === 'essay') {
              const inputEl = quizForm.querySelector(`input[name="q${qNum}"]`);
              studentAnswer = inputEl ? inputEl.value.trim() : '';
              
              if (q.type === 'identification' && q.answer && studentAnswer.toLowerCase() === q.answer.trim().toLowerCase()) {
                  score++;
                  isCorrect = true;
              }
              if (q.type === 'essay') {
                  isCorrect = true;
              }
          }

          studentAnswers.push({
              question: q.question,
              type: q.type,
              givenAnswer: studentAnswer,
              correctAnswer: q.answer,
              isCorrect: isCorrect
          });
      });

      const attempt = {
          quizId: currentQuiz.id,
          studentId: user.id,
          attemptedAt: Date.now(),
          score: score,
          totalPossible: totalPossible,
          answers: studentAnswers 
      };
      
      const attempts = loadAttempts();
      attempts.push(attempt);
      saveAttempts(attempts);

      cancelQuiz(); // Clear container, stop timer, reset state
      alert(`Quiz Submitted! Your score is ${score} out of ${totalPossible}.`);
      refresh(); // Reload lists
  }

    function refresh(){
      const quizzes = loadQuizzes();
      const attempts = loadAttempts().filter(a=> a.studentId===user.id);

      attemptedList.innerHTML = '';
      if(attempts.length===0) attemptedList.innerHTML = '<div class="note">No Attempted Quiz.</div>';
      attempts.forEach(a=>{
        const q = quizzes.find(x=>x.id===a.quizId);
        const div = document.createElement('div');
        div.className = 'quiz-item card';
        div.innerHTML = `<div><strong>${q?.title || 'Deleted quiz'}</strong><div class="note">${new Date(a.attemptedAt).toLocaleString()} • Score: ${a.score}/${a.totalPossible}</div></div>`;
        attemptedList.appendChild(div);
      });

      const active = quizzes.filter(q => !attempts.find(a=>a.quizId===q.id));
      activeList.innerHTML = '';
      if(active.length===0) activeList.innerHTML = '<div class="note">No Active Quiz.</div>';
      active.forEach(q=>{
        const div = document.createElement('div');
        div.className = 'quiz-item card';
        div.innerHTML = `<div>
          <strong>${q.title}</strong>
          <div class="note">${q.subject} • ${q.questions.length} q • ${q.password? '🔒 password':'open'}</div>
        </div>
        <div><button class="btn small take-quiz">Take</button></div>`;
        activeList.appendChild(div);

        div.querySelector('.take-quiz').addEventListener('click', ()=>{
          currentQuiz = q;
          if (q.password) {
              renderPasswordForm(q);
          } else {
              renderQuizQuestions(q);
          }
        });
      });
    }
    
    refresh();
});
