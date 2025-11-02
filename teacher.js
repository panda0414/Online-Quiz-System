document.addEventListener('DOMContentLoaded', () => {
  const user = getCurrentUser();
  if (!user || user.role !== 'teacher') { 
    window.location = 'index.html'; 
    return; 
  }

  const nameEl = document.getElementById('s-name');
  const emailEl = document.getElementById('s-email');
  const welcomeEl = document.getElementById('s-name-welcome');
  const createdList = document.getElementById('created-list');
  const avatarImg = document.getElementById('s-avatar');
  const avatarInput = document.getElementById('avatar-input');
  const logoutBtnLeft = document.getElementById('btn-logout-left');
  const quizTitleInput = document.getElementById('quiz-title');
  const quizSubjectInput = document.getElementById('quiz-subject');
  const quizPasswordInput = document.getElementById('quiz-password');
  const quizTypeSelect = document.getElementById('quiz-type');
  const quizHoursInput = document.getElementById('quiz-hours');
  const quizMinutesInput = document.getElementById('quiz-minutes');
  const quizSecondsInput = document.getElementById('quiz-seconds');
  const saveQuizBtn = document.getElementById('save-quiz-btn');
  const questionList = document.getElementById('question-list');
  const addQuestionBtn = document.getElementById('add-question-btn');

addQuestionBtn.addEventListener('click', () => {
    const type = document.getElementById('quiz-type').value; 

    const qDiv = document.createElement('div');
    qDiv.className = 'question-box mt';
    qDiv.style.cssText = 'border:1px solid #aaa; border-radius:8px; padding:10px; margin-bottom:10px; background:#f8f8f8;';
    qDiv.setAttribute('data-q-type', type);

    const commonInputStyle = 'width:100%; padding:6px; border-radius:6px; border:1px solid #888; margin-bottom:6px; box-sizing:border-box;';
    const questionInput = document.createElement('textarea');
    questionInput.placeholder = 'Enter your question here';
    questionInput.className = 'q-text-input'; 
    questionInput.style.cssText = commonInputStyle.replace('margin-bottom:6px;', 'margin-bottom:6px;');
    qDiv.appendChild(questionInput);

    if(type === 'multiple-choice'){
        for(let i=1; i<=4; i++){
            const choice = document.createElement('input');
            choice.type = 'text';
            choice.placeholder = `Choice ${i}`;
            choice.className = `choice-input`;
            choice.style.cssText = commonInputStyle.replace('margin-bottom:6px;', 'margin-bottom:4px;');
            qDiv.appendChild(choice);
        }
        const answer = document.createElement('input');
        answer.type = 'text';
        answer.placeholder = 'Correct Answer (e.g., Choice 1, Choice 2, etc.)';
        answer.className = 'answer-input';
        answer.style.cssText = commonInputStyle.replace('margin-bottom:6px;', 'margin-bottom:4px;');
        qDiv.appendChild(answer);
    } else if(type === 'true-false'){
        const answer = document.createElement('select');
        answer.innerHTML = '<option value="">Select Answer</option><option value="True">True</option><option value="False">False</option>';
        answer.className = 'answer-input';
        answer.style.cssText = commonInputStyle.replace('margin-bottom:6px;', 'margin-bottom:4px;');
        qDiv.appendChild(answer);
    } else if(type === 'identification' || type === 'essay'){
        const answer = document.createElement('input');
        answer.type = 'text';
        answer.placeholder = `Answer (Required for ${type === 'identification' ? 'Identification' : 'Essay - Optional'})`;
        answer.className = 'answer-input';
        answer.style.cssText = commonInputStyle.replace('margin-bottom:6px;', 'margin-bottom:4px;');
        qDiv.appendChild(answer);
    }
    
    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'Remove';
    deleteBtn.className = 'btn ghost small';
    deleteBtn.style.cssText = 'float:right; margin-top:5px;';
    deleteBtn.onclick = () => qDiv.remove();
    qDiv.appendChild(deleteBtn);

    questionList.appendChild(qDiv);
});

function handleDeleteQuiz(event) {
    const quizId = parseInt(event.target.dataset.quizId);
    
    if (!confirm('Are you sure you want to delete this quiz? This action cannot be undone and will delete all student attempts related to it.')) {
        return;
    }

    let allQuizzes = loadQuizzes();
    
    const updatedQuizzes = allQuizzes.filter(q => q.id !== quizId);
    
    saveQuizzes(updatedQuizzes);

    if (typeof loadAttempts === 'function' && typeof saveAttempts === 'function') {
        let allAttempts = loadAttempts();
        const updatedAttempts = allAttempts.filter(a => a.quizId !== quizId);
        saveAttempts(updatedAttempts);
    }

    alert('Quiz deleted successfully.');

    refreshCreatedQuizzes();
}

function collectQuestions() {
    const questions = [];
    document.querySelectorAll('#question-list .question-box').forEach(qDiv => {
        const type = qDiv.getAttribute('data-q-type');
        const questionText = qDiv.querySelector('.q-text-input').value.trim();
        const answerInput = qDiv.querySelector('.answer-input');
        const answer = answerInput ? answerInput.value.trim() : '';
        
        const q = {
            question: questionText,
            type: type,
            answer: answer
        };
        
        if (type === 'multiple-choice') {
            const choices = Array.from(qDiv.querySelectorAll('.choice-input')).map(input => input.value.trim());
            q.choices = choices;
        }
        
        if (questionText) { 
            questions.push(q);
        }
    });
    return questions;
}

  nameEl.textContent = user.fullName;
  emailEl.textContent = user.email;
  welcomeEl.textContent = ` ${user.fullName}`;

  if(user.avatar){
    avatarImg.src = user.avatar;
  }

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

  logoutBtnLeft.addEventListener('click', logout); 

  function refreshCreatedQuizzes(){
    const quizzes = loadQuizzes().filter(q => q.teacherId === user.id); 
    createdList.innerHTML = '';
    if(quizzes.length === 0){
      createdList.innerHTML = '<div class="note">No Created Quiz.</div>';
    } else {

      const attempts = typeof loadAttempts === 'function' ? loadAttempts() : [];
      const users = typeof loadUsers === 'function' ? loadUsers() : [];

      quizzes.forEach(q=>{
        const div = document.createElement('div');
        div.className = 'quiz-item card row space-between'; 
        
        const quizAttempts = attempts.filter(a => a.quizId === q.id);

        let attemptsHTML = '';
        if (quizAttempts.length === 0) {
          attemptsHTML = '<div class="note">No student attempts yet.</div>';
        } else {
          attemptsHTML = `
            <div class="mt"><strong>Student Results:</strong></div>
            <table style="width:100%; margin-top:8px; border-collapse:collapse; font-size:13px;">
              <thead>
                <tr style="background:#f1f1f1;">
                  <th style="text-align:left; padding:8px; border-bottom:1px solid #ddd;">Email</th>
                  <th style="text-align:left; padding:8px; border-bottom:1px solid #ddd;">Score</th>
                  <th style="text-align:left; padding:8px; border-bottom:1px solid #ddd;">Date & Time</th>
                </tr>
              </thead>
              <tbody>
                ${quizAttempts.map(a => {
                  // find the student by id to get email
                  const su = users.find(u => u.id === a.studentId);
                  const email = su ? su.email : (a.email || 'Unknown');
                  const dateStr = a.attemptedAt ? new Date(a.attemptedAt).toLocaleString() : (a.dateTime || '');
                  const scoreText = (typeof a.score !== 'undefined' && typeof a.totalPossible !== 'undefined') ? `${a.score}/${a.totalPossible}` : (a.score ?? '');
                  return `<tr>
                    <td style="padding:8px; border-bottom:1px solid #eee;">${email}</td>
                    <td style="padding:8px; border-bottom:1px solid #eee;">${scoreText}</td>
                    <td style="padding:8px; border-bottom:1px solid #eee;">${dateStr}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          `;
        }

        div.innerHTML = `
            <div>
                <strong>${q.title}</strong>
                <div class="note">${q.subject} • ${q.questions.length || 0} q</div>
            </div>
            <div>
                <button class="btn ghost small delete-quiz-btn" data-quiz-id="${q.id}">Delete</button>
            </div>
        `;

        createdList.appendChild(div);

        const attemptsContainer = document.createElement('div');
        attemptsContainer.className = 'quiz-attempts card mt';
        attemptsContainer.style.padding = '12px';
        attemptsContainer.innerHTML = attemptsHTML;
        createdList.appendChild(attemptsContainer);
      });
      
      document.querySelectorAll('.delete-quiz-btn').forEach(button => {
          button.addEventListener('click', handleDeleteQuiz);
      });
    }
  }

  refreshCreatedQuizzes();

  saveQuizBtn.addEventListener('click', () => {
    const title = quizTitleInput.value.trim();
    const subject = quizSubjectInput.value.trim();

    if(!title || !subject){
      alert('Please enter both Quiz Title and Subject.');
      return;
    }
    
    const questions = collectQuestions(); 
    
    if (questions.length === 0) {
        alert('Please add at least one question before saving the quiz.');
        return;
    }

    const password = quizPasswordInput.value.trim();
    const type = quizTypeSelect.value;
    const hours = parseInt(quizHoursInput.value) || 0;
    const minutes = parseInt(quizMinutesInput.value) || 0;
    const seconds = parseInt(quizSecondsInput.value) || 0;
    const totalTime = hours*3600 + minutes*60 + seconds; 

    const newQuiz = {
      id: Date.now(), 
      teacherId: user.id,
      title,
      subject,
      password: password || '',
      type,
      timer: totalTime,
      questions 
    };

    const quizzes = loadQuizzes();
    quizzes.push(newQuiz); 
    saveQuizzes(quizzes); 

    // Clear form and reset state
    quizTitleInput.value = '';
    quizSubjectInput.value = '';
    quizPasswordInput.value = '';
    quizTypeSelect.value = 'multiple-choice';
    quizHoursInput.value = '';
    quizMinutesInput.value = '';
    quizSecondsInput.value = '';
    questionList.innerHTML = ''; 

    refreshCreatedQuizzes();
    alert('Quiz saved successfully!');
  });
});
