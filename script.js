document.addEventListener('DOMContentLoaded', function() {
    // ---------- Инициализация данных ----------
    let subjects = [];
    let schedule = [];
    let locked = []; // матрица булевых значений: true - ячейка заблокирована
    let currentMode = 'manual';

    // Константы - 8 уроков
    const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт'];
    const DAYS_FULL = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница'];
    const LESSONS_PER_DAY = 8;
    const TOTAL_SLOTS = DAYS.length * LESSONS_PER_DAY;

    // Элементы DOM
    const subjectsListDiv = document.getElementById('subjectsList');
    const scheduleBody = document.getElementById('scheduleBody');
    const modeIndicator = document.getElementById('modeIndicator');
    const infoBox = document.getElementById('infoBox');
    const scheduleStats = document.getElementById('scheduleStats');
    const totalHoursInfo = document.querySelector('.hours-used');
    const manualModeBtn = document.getElementById('manualModeBtn');
    const autoModeBtn = document.getElementById('autoModeBtn');
    const generateBtn = document.getElementById('generateBtn');
    const exportPdfBtn = document.getElementById('exportPdfBtn');
    const teacherName = document.getElementById('teacherName');
    const className = document.getElementById('className');
    
    // Элементы формы
    const subjectName = document.getElementById('subjectName');
    const subjectColor = document.getElementById('subjectColor');
    const subjectComplexity = document.getElementById('subjectComplexity');
    const addSubjectBtn = document.getElementById('addSubjectBtn');
    const hoursMinus = document.getElementById('hoursMinus');
    const hoursPlus = document.getElementById('hoursPlus');
    const hoursValue = document.getElementById('hoursValue');

    // Текущее значение часов
    let currentHours = 4;

    // ---------- Вспомогательные функции ----------
    function generateId() {
        return Date.now() + Math.random().toString(36).substr(2, 9);
    }

    function initEmptySchedule() {
        schedule = Array(DAYS.length).fill().map(() => Array(LESSONS_PER_DAY).fill(null));
        locked = Array(DAYS.length).fill().map(() => Array(LESSONS_PER_DAY).fill(false));
    }
    
    // Инициализируем пустое расписание
    initEmptySchedule();

    // Подсчет заполненных часов
    function countFilledHours() {
        let count = 0;
        for (let d = 0; d < schedule.length; d++) {
            for (let l = 0; l < schedule[d].length; l++) {
                if (schedule[d][l] !== null) count++;
            }
        }
        return count;
    }

    // Подсчет использованных часов предметов (сумма hours всех предметов)
    function getUsedHours() {
        return subjects.reduce((sum, subj) => sum + subj.hours, 0);
    }

    // Обновление статистики
    function updateStats() {
        const filled = countFilledHours();
        scheduleStats.textContent = `${filled}/${TOTAL_SLOTS} занято`;
        
        const used = getUsedHours();
        totalHoursInfo.textContent = used;
        
        if (used > TOTAL_SLOTS) {
            totalHoursInfo.style.color = '#e06b6b';
        } else {
            totalHoursInfo.style.color = 'rgb(30, 45, 66)';
        }
    }

    // ---------- Отрисовка списка предметов ----------
    function renderSubjectsList() {
        if (subjects.length === 0) {
            subjectsListDiv.innerHTML = '<div class="empty-state">➕ Добавьте первый предмет</div>';
            updateStats();
            return;
        }

        const sortedSubjects = [...subjects].sort((a, b) => {
            if (b.complexity !== a.complexity) return b.complexity - a.complexity;
            return a.name.localeCompare(b.name);
        });

        let html = '';
        sortedSubjects.forEach(subj => {
            const complexityClass = ['', 'easy', 'medium', 'hard'][subj.complexity] || '';
            const complexityText = ['', 'Легкий', 'Средний', 'Сложный'][subj.complexity] || '';
            
            html += `
                <div class="subject-chip">
                    <span class="subject-color" style="background-color: ${subj.color};"></span>
                    <div class="subject-info">
                        <span class="subject-name">${subj.name}</span>
                        <div class="subject-meta">
                            <span>${subj.hours} ч</span>
                            <span class="complexity-badge ${complexityClass}">${complexityText}</span>
                        </div>
                    </div>
                    <button class="remove-subject" data-id="${subj.id}" title="Удалить">✕</button>
                </div>
            `;
        });
        subjectsListDiv.innerHTML = html;

        document.querySelectorAll('.remove-subject').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.dataset.id;
                removeSubjectById(id);
            });
        });

        updateStats();
    }

    // Удаление предмета (без подтверждения)
    function removeSubjectById(id) {
        subjects = subjects.filter(s => s.id !== id);
        
        for (let d = 0; d < schedule.length; d++) {
            for (let l = 0; l < schedule[d].length; l++) {
                if (schedule[d][l] === id) {
                    schedule[d][l] = null;
                    locked[d][l] = false;
                }
            }
        }
        
        renderSubjectsList();
        renderScheduleTable();
        updateStats();
        showMessage('Предмет удален', 'success');
    }

    // ---------- Отрисовка таблицы расписания с поддержкой блокировки ----------
    function renderScheduleTable() {
        let html = '';
        for (let lesson = 0; lesson < LESSONS_PER_DAY; lesson++) {
            html += '<tr>';
            html += `<td class="lesson-col">${lesson + 1}</td>`;
            
            for (let day = 0; day < DAYS.length; day++) {
                const subjectId = schedule[day][lesson];
                const subject = subjects.find(s => s.id === subjectId);
                const color = subject ? subject.color : 'transparent';
                const name = subject ? subject.name : '—';
                const isLocked = locked[day][lesson];

                if (currentMode === 'manual') {
                    // В ручном режиме показываем select и кнопку блокировки
                    html += `<td style="background-color: ${color}15; position: relative; padding-right: 30px;">`;
                    html += `<select class="lesson-select" data-day="${day}" data-lesson="${lesson}" style="background-color: ${color}10; width: calc(100% - 30px);">`;
                    html += `<option value="">—</option>`;
                    
                    const sortedForSelect = [...subjects].sort((a, b) => {
                        if (b.complexity !== a.complexity) return b.complexity - a.complexity;
                        return a.name.localeCompare(b.name);
                    });
                    
                    sortedForSelect.forEach(subj => {
                        const selected = (subj.id === subjectId) ? 'selected' : '';
                        html += `<option value="${subj.id}" ${selected}>${subj.name}</option>`;
                    });
                    
                    html += `</select>`;
                    html += `<button class="lock-btn" data-day="${day}" data-lesson="${lesson}" style="position: absolute; right: 2px; top: 50%; transform: translateY(-50%); background: none; border: none; font-size: 1.2rem; cursor: pointer; padding: 8px;">${isLocked ? '🔒' : '🔓'}</button>`;
                    html += `</td>`;
                } else {
                    // В авто-режиме показываем только название, блокировка визуально отображается иконкой
                    html += `<td style="background-color: ${color}30; font-weight: 500; position: relative;">`;
                    html += name;
                    if (isLocked) {
                        html += `<span style="position: absolute; right: 2px; top: 2px; font-size: 1rem;">🔒</span>`;
                    }
                    html += `</td>`;
                }
            }
            html += '</tr>';
        }
        scheduleBody.innerHTML = html;

        // Обработчики для select
        if (currentMode === 'manual') {
            document.querySelectorAll('.lesson-select').forEach(select => {
                select.addEventListener('change', function(e) {
                    const day = parseInt(this.dataset.day);
                    const lesson = parseInt(this.dataset.lesson);
                    const newSubjectId = this.value || null;
                    
                    schedule[day][lesson] = newSubjectId;
                    renderScheduleTable();
                    updateStats();
                });
            });

            // Обработчики для кнопок блокировки
            document.querySelectorAll('.lock-btn').forEach(btn => {
                btn.addEventListener('click', function(e) {
                    e.stopPropagation();
                    const day = parseInt(this.dataset.day);
                    const lesson = parseInt(this.dataset.lesson);
                    locked[day][lesson] = !locked[day][lesson];
                    renderScheduleTable();
                });
            });
        }
    }

    // ---------- Подсчёт уже использованных часов предметов ----------
    function getUsedHoursPerSubject() {
        const used = {};
        subjects.forEach(s => used[s.id] = 0);
        for (let d = 0; d < schedule.length; d++) {
            for (let l = 0; l < schedule[d].length; l++) {
                const id = schedule[d][l];
                if (id && used.hasOwnProperty(id)) {
                    used[id]++;
                }
            }
        }
        return used;
    }

    // ---------- Проверка на наличие одинаковых предметов подряд ----------
    function hasConsecutiveLessons(day, lesson, subjectId, schedule) {
        if (lesson > 0 && schedule[day][lesson - 1] === subjectId) return true;
        if (lesson < LESSONS_PER_DAY - 1 && schedule[day][lesson + 1] === subjectId) return true;
        return false;
    }

    // ---------- Проверка на количество предметов в день ----------
    function getSubjectCountInDay(day, subjectId, schedule) {
        let count = 0;
        for (let l = 0; l < LESSONS_PER_DAY; l++) {
            if (schedule[day][l] === subjectId) count++;
        }
        return count;
    }

    // ---------- Автоматическая генерация расписания ----------
    function generateSchedule() {
        if (subjects.length === 0) {
            showMessage('Добавьте предметы для генерации', 'error');
            return;
        }

        const totalHours = subjects.reduce((acc, s) => acc + s.hours, 0);
        if (totalHours > TOTAL_SLOTS) {
            showMessage('Сумма часов больше доступных слотов', 'error');
            return;
        }

        const usedHours = getUsedHoursPerSubject();
        
        const currentDayLoad = Array(DAYS.length).fill(0);
        for (let d = 0; d < DAYS.length; d++) {
            for (let l = 0; l < LESSONS_PER_DAY; l++) {
                if (schedule[d][l] !== null) currentDayLoad[d]++;
            }
        }

        const targetPerDay = Math.floor(totalHours / DAYS.length);
        const remainder = totalHours % DAYS.length;
        const maxPerDay = targetPerDay + (remainder > 0 ? 1 : 0);

        let availableCells = [];
        for (let d = 0; d < DAYS.length; d++) {
            for (let l = 0; l < LESSONS_PER_DAY; l++) {
                if (!locked[d][l] && schedule[d][l] === null) {
                    availableCells.push({ day: d, lesson: l });
                }
            }
        }

        availableCells.sort((a, b) => a.lesson - b.lesson || a.day - b.day);

        let subjectsPool = subjects
            .map(s => ({
                ...s,
                remainingHours: Math.max(0, s.hours - (usedHours[s.id] || 0)),
                lastPlacedDay: -1
            }))
            .filter(s => s.remainingHours > 0);

        if (subjectsPool.length === 0) {
            showMessage('Все часы уже распределены', 'info');
            return;
        }

        subjectsPool.sort((a, b) => b.complexity - a.complexity || b.remainingHours - a.remainingHours);

        for (const cell of availableCells) {
            if (subjectsPool.length === 0) break;
            if (currentDayLoad[cell.day] >= maxPerDay) continue;
            
            const suitableSubjects = subjectsPool.filter(subj => 
                !hasConsecutiveLessons(cell.day, cell.lesson, subj.id, schedule) &&
                getSubjectCountInDay(cell.day, subj.id, schedule) < 2
            );
            
            if (suitableSubjects.length === 0) continue;
            
            suitableSubjects.sort((a, b) => {
                const aPreferred = (a.complexity === 3 && [1,2,3].includes(cell.day)) ? 0 : 1;
                const bPreferred = (b.complexity === 3 && [1,2,3].includes(cell.day)) ? 0 : 1;
                if (aPreferred !== bPreferred) return aPreferred - bPreferred;
                return b.complexity - a.complexity;
            });
            
            const selected = suitableSubjects[0];
            schedule[cell.day][cell.lesson] = selected.id;
            selected.remainingHours--;
            currentDayLoad[cell.day]++;
            
            if (selected.remainingHours === 0) {
                subjectsPool = subjectsPool.filter(s => s.id !== selected.id);
            }
        }

        renderScheduleTable();
        updateStats();
        showMessage('Расписание сгенерировано', 'success');
    }

    // ---------- Переключение режимов ----------
    function setMode(mode) {
        currentMode = mode;
        
        manualModeBtn.classList.toggle('active', mode === 'manual');
        autoModeBtn.classList.toggle('active', mode === 'auto');
        
        if (mode === 'manual') {
            modeIndicator.innerHTML = '✏️ Ручной режим';
            infoBox.innerHTML = '<strong>💡 Подсказка:</strong> Нажимайте на ячейки, чтобы выбрать предмет. 🔒 - закрепить ячейку.';
        } else {
            modeIndicator.innerHTML = '🤖 Авто-режим';
            infoBox.innerHTML = '<strong>💡 Подсказка:</strong> Нажмите "Сгенерировать" для создания расписания.';
        }
        
        renderScheduleTable();
    }

    // Показ сообщения
    function showMessage(text, type = 'info') {
        infoBox.innerHTML = `<strong>${type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️'}</strong> ${text}`;
        setTimeout(() => {
            if (subjects.length === 0) {
                infoBox.innerHTML = '<strong>💡 Подсказка:</strong> Добавьте предметы, чтобы начать.';
            } else if (currentMode === 'manual') {
                infoBox.innerHTML = '<strong>💡 Подсказка:</strong> Нажимайте на ячейки, чтобы выбрать предмет. 🔒 - закрепить ячейку.';
            } else {
                infoBox.innerHTML = '<strong>💡 Подсказка:</strong> Нажмите "Сгенерировать" для создания расписания.';
            }
        }, 3000);
    }

    // ---------- ЭКСПОРТ В PDF (исправленная версия с html2canvas) ----------
    function exportToPDF() {
        if (subjects.length === 0) {
            showMessage('Сначала добавьте предметы', 'error');
            return;
        }

        // Проверяем наличие html2canvas
        if (typeof html2canvas === 'undefined') {
            showMessage('Ошибка: библиотека html2canvas не подключена. Добавьте скрипт в HTML.', 'error');
            return;
        }

        try {
            // Показываем сообщение о начале генерации
            showMessage('Генерация PDF... Пожалуйста, подождите', 'info');
            
            // Создаем временный контейнер для таблицы
            const tempDiv = document.createElement('div');
            tempDiv.style.backgroundColor = 'white';
            tempDiv.style.padding = '25px';
            tempDiv.style.width = '1200px'; // Ширина для хорошего качества
            tempDiv.style.borderRadius = '8px';
            tempDiv.style.boxShadow = '0 4px 8px rgba(0,0,0,0.1)';
            tempDiv.style.fontFamily = 'Arial, Helvetica, sans-serif';
            
            // Добавляем заголовок
            let title = 'Расписание занятий';
            if (teacherName.value.trim() || className.value.trim()) {
                const teacher = teacherName.value.trim();
                const classText = className.value.trim();
                if (teacher && classText) title = teacher + ' • ' + classText;
                else if (teacher) title = teacher;
                else if (classText) title = 'Класс ' + classText;
            }
            
            const titleEl = document.createElement('h2');
            titleEl.textContent = title;
            titleEl.style.textAlign = 'center';
            titleEl.style.marginBottom = '25px';
            titleEl.style.color = '#1a2634';
            titleEl.style.fontSize = '22px';
            titleEl.style.fontWeight = 'bold';
            titleEl.style.fontFamily = 'Arial, Helvetica, sans-serif';
            tempDiv.appendChild(titleEl);
            
            // Создаем таблицу
            const table = document.createElement('table');
            table.style.borderCollapse = 'collapse';
            table.style.width = '100%';
            table.style.fontFamily = 'Arial, Helvetica, sans-serif';
            table.style.fontSize = '14px';
            table.style.boxShadow = '0 2px 4px rgba(0,0,0,0.05)';
            
            // Заголовок таблицы
            const thead = document.createElement('thead');
            const headerRow = document.createElement('tr');
            
            // Ячейка "Урок"
            const thLesson = document.createElement('th');
            thLesson.textContent = 'Урок';
            thLesson.style.backgroundColor = '#85b2d3';
            thLesson.style.color = 'white';
            thLesson.style.padding = '12px 8px';
            thLesson.style.border = '1px solid #a0c4e2';
            thLesson.style.textAlign = 'center';
            thLesson.style.fontWeight = 'bold';
            thLesson.style.fontSize = '15px';
            headerRow.appendChild(thLesson);
            
            // Дни недели
            DAYS_FULL.forEach(day => {
                const th = document.createElement('th');
                th.textContent = day;
                th.style.backgroundColor = '#85b2d3';
                th.style.color = 'white';
                th.style.padding = '12px 8px';
                th.style.border = '1px solid #a0c4e2';
                th.style.textAlign = 'center';
                th.style.fontWeight = 'bold';
                th.style.fontSize = '15px';
                headerRow.appendChild(th);
            });
            
            thead.appendChild(headerRow);
            table.appendChild(thead);
            
            // Тело таблицы
            const tbody = document.createElement('tbody');
            
            for (let lesson = 0; lesson < LESSONS_PER_DAY; lesson++) {
                const row = document.createElement('tr');
                
                // Номер урока
                const tdLesson = document.createElement('td');
                tdLesson.textContent = lesson + 1;
                tdLesson.style.backgroundColor = '#d6d4df';
                tdLesson.style.padding = '10px 8px';
                tdLesson.style.border = '1px solid #c0c0c0';
                tdLesson.style.textAlign = 'center';
                tdLesson.style.fontWeight = 'bold';
                tdLesson.style.fontSize = '14px';
                row.appendChild(tdLesson);
                
                // Ячейки дней
                for (let day = 0; day < DAYS.length; day++) {
                    const subjectId = schedule[day][lesson];
                    const subject = subjects.find(s => s.id === subjectId);
                    const td = document.createElement('td');
                    
                    let text = subject ? subject.name : '—';
                    if (locked[day][lesson]) {
                        text = '◉ ' + text; // Используем символ вместо эмодзи
                    }
                    
                    td.textContent = text;
                    td.style.padding = '10px 8px';
                    td.style.border = '1px solid #c0c0c0';
                    td.style.textAlign = 'center';
                    td.style.fontSize = '14px';
                    
                    // Добавляем цвет фона
                    if (subject) {
                        // Конвертируем HEX цвет в RGB с прозрачностью
                        const hex = subject.color;
                        const r = parseInt(hex.slice(1, 3), 16);
                        const g = parseInt(hex.slice(3, 5), 16);
                        const b = parseInt(hex.slice(5, 7), 16);
                        td.style.backgroundColor = `rgba(${r}, ${g}, ${b}, 0.15)`;
                    } else {
                        td.style.backgroundColor = '#f9f9f9';
                    }
                    
                    // Для закрепленных уроков делаем текст жирным
                    if (locked[day][lesson]) {
                        td.style.fontWeight = 'bold';
                    }
                    
                    row.appendChild(td);
                }
                
                tbody.appendChild(row);
            }
            
            table.appendChild(tbody);
            tempDiv.appendChild(table);
            
            // Добавляем статистику
            const statsEl = document.createElement('div');
            statsEl.style.marginTop = '20px';
            statsEl.style.fontFamily = 'Arial, Helvetica, sans-serif';
            statsEl.style.fontSize = '13px';
            statsEl.style.color = '#555';
            statsEl.style.padding = '8px 0';
            statsEl.style.borderTop = '1px dashed #ccc';
            
            const filled = countFilledHours();
            const used = getUsedHours();
            statsEl.textContent = `Всего занятий: ${filled} из ${TOTAL_SLOTS} | Всего часов по предметам: ${used}`;
            tempDiv.appendChild(statsEl);
            
            // Добавляем дату генерации
            const dateEl = document.createElement('div');
            dateEl.style.marginTop = '5px';
            dateEl.style.fontFamily = 'Arial, Helvetica, sans-serif';
            dateEl.style.fontSize = '11px';
            dateEl.style.color = '#888';
            dateEl.style.textAlign = 'right';
            
            const now = new Date();
            const dateStr = now.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
            dateEl.textContent = `Сгенерировано: ${dateStr}`;
            tempDiv.appendChild(dateEl);
            
            // Добавляем временный div в body (скрыто)
            tempDiv.style.position = 'absolute';
            tempDiv.style.left = '-9999px';
            tempDiv.style.top = '-9999px';
            tempDiv.style.zIndex = '-1000';
            document.body.appendChild(tempDiv);
            
            // Используем html2canvas для создания изображения
            html2canvas(tempDiv, {
                scale: 2, // Хорошее качество
                backgroundColor: '#ffffff',
                logging: false,
                allowTaint: false,
                useCORS: true,
                windowWidth: 1200,
                windowHeight: tempDiv.offsetHeight
            }).then(canvas => {
                // Удаляем временный div
                document.body.removeChild(tempDiv);
                
                // Создаем PDF
                const { jsPDF } = window.jspdf;
                const imgData = canvas.toDataURL('image/png');
                
                // Рассчитываем размеры для PDF (A4 landscape)
                const pdf = new jsPDF({
                    orientation: 'landscape',
                    unit: 'mm',
                    format: 'a4'
                });
                
                const pdfWidth = pdf.internal.pageSize.getWidth();
                const pdfHeight = pdf.internal.pageSize.getHeight();
                
                // Соотношение сторон
                const imgWidth = canvas.width;
                const imgHeight = canvas.height;
                const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight);
                
                const width = imgWidth * ratio;
                const height = imgHeight * ratio;
                
                // Центрируем на странице
                const x = (pdfWidth - width) / 2;
                const y = (pdfHeight - height) / 2;
                
                pdf.addImage(imgData, 'PNG', x, y, width, height);
                
                // Сохраняем
                let fileName = 'raspisanie.pdf';
                if (teacherName.value.trim() || className.value.trim()) {
                    const teacher = teacherName.value.trim().replace(/\s+/g, '_');
                    const classText = className.value.trim().replace(/\s+/g, '_');
                    if (teacher && classText) fileName = 'raspisanie_' + teacher + '_' + classText + '.pdf';
                    else if (teacher) fileName = 'raspisanie_' + teacher + '.pdf';
                    else if (classText) fileName = 'raspisanie_' + classText + '.pdf';
                }
                
                pdf.save(fileName);
                showMessage('PDF успешно создан!', 'success');
            }).catch(error => {
                console.error('Ошибка html2canvas:', error);
                if (document.body.contains(tempDiv)) {
                    document.body.removeChild(tempDiv);
                }
                showMessage('Ошибка при создании PDF: ' + error.message, 'error');
            });
            
        } catch (error) {
            console.error('Ошибка при создании PDF:', error);
            showMessage('Ошибка при создании PDF: ' + error.message, 'error');
        }
    }

    // ---------- Управление часами ----------
    function updateHoursDisplay() {
        hoursValue.textContent = currentHours;
    }

    hoursMinus.addEventListener('click', () => {
        if (currentHours > 1) {
            currentHours--;
            updateHoursDisplay();
        }
    });

    hoursPlus.addEventListener('click', () => {
        if (currentHours < 8) {
            currentHours++;
            updateHoursDisplay();
        }
    });

    // ---------- Событие добавления предмета ----------
    function addNewSubject() {
        const name = subjectName.value.trim();
        if (!name) {
            showMessage('Введите название предмета', 'error');
            subjectName.focus();
            return;
        }

        const newSubject = {
            id: generateId(),
            name: name,
            hours: currentHours,
            color: subjectColor.value,
            complexity: parseInt(subjectComplexity.value)
        };

        subjects.push(newSubject);
        subjectName.value = '';
        subjectName.focus();
        
        renderSubjectsList();
        renderScheduleTable();
        updateStats();
        showMessage('Предмет добавлен', 'success');
    }

    addSubjectBtn.addEventListener('click', addNewSubject);
    
    subjectName.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            addNewSubject();
        }
    });

    // Кнопки режимов
    manualModeBtn.addEventListener('click', () => setMode('manual'));
    autoModeBtn.addEventListener('click', () => setMode('auto'));
    generateBtn.addEventListener('click', generateSchedule);
    exportPdfBtn.addEventListener('click', exportToPDF);

    // ---------- Инициализация ----------
    renderSubjectsList();
    setMode(currentMode);
    renderScheduleTable();
    updateStats();
    updateHoursDisplay();
});