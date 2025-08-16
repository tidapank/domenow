import jsPDF from 'jspdf';
import { DailyRecord, Task, Appointment, Contact, DailyObjective } from '@/types/database';

export const generatePDF = (
  dailyRecord: DailyRecord, 
  tasks: Task[], 
  appointments: Appointment[], 
  contacts: Contact[], 
  dailyObjectives: DailyObjective[],
  userName: string,
  monthlyFinancialGoal: number,
  monthlyIncomeSum: number,
  monthlyProgressPercentage: number
) => {
  const doc = new jsPDF();
  
  // Set up the document
  doc.setFont('helvetica');
  
  // Header with gradient effect simulation
  doc.setFillColor(37, 99, 235); // Blue color
  doc.rect(0, 0, 210, 40, 'F');
  
  // White text on blue background
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.text('TODODAY', 105, 20, { align: 'center' });
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text('Fiche de productivité quotidienne', 105, 30, { align: 'center' });
  
  // Reset text color
  doc.setTextColor(0, 0, 0);
  
  // User info section
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Informations utilisateur', 20, 55);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Utilisateur: ${userName}`, 20, 65);
  doc.text(`Date: ${new Date(dailyRecord.date).toLocaleDateString('fr-FR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })}`, 20, 72);
  doc.text(`Généré le: ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}`, 20, 79);
  
  // Time tracking section
  doc.setFillColor(248, 250, 252); // Light gray background
  doc.rect(15, 85, 180, 25, 'F');
  doc.rect(15, 85, 180, 25); // Border
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Suivi du temps', 20, 95);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Heure d'arrivée: ${dailyRecord.arrival_time || 'Non renseigné'}`, 20, 102);
  doc.text(`Heure de départ: ${dailyRecord.departure_time || 'Non renseigné'}`, 120, 102);
  
  // Daily objectives section
  let currentY = 125;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Objectifs journaliers', 20, currentY);
  
  currentY += 10;
  if (dailyObjectives.length > 0) {
    dailyObjectives.forEach((objective, index) => {
      if (currentY > 250) {
        doc.addPage();
        currentY = 20;
      }
      
      const status = objective.achieved ? '✓' : '○';
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(`${status} ${objective.title}`, 20, currentY);
      currentY += 6;
    });
  } else {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'italic');
    doc.text('Aucun objectif défini', 20, currentY);
    currentY += 10;
  }
  
  currentY += 10;
  
  // Financial section
  doc.setFillColor(240, 253, 244); // Light green background
  doc.rect(15, currentY, 180, 35, 'F');
  doc.rect(15, currentY, 180, 35);
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Suivi financier', 20, currentY + 10);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Objectif mensuel: ${monthlyFinancialGoal.toLocaleString()} FCFA`, 20, currentY + 20);
  doc.text(`Revenus du mois: ${monthlyIncomeSum.toLocaleString()} FCFA`, 20, currentY + 27);
  doc.text(`Progression: ${Math.round(monthlyProgressPercentage)}%`, 120, currentY + 20);
  doc.text(`Revenu journalier: ${(dailyRecord.income_fcfa || 0).toLocaleString()} FCFA`, 120, currentY + 27);
  
  currentY += 45;
  
  // Other metrics section
  doc.setFillColor(240, 253, 244); // Light green background
  doc.rect(15, currentY, 180, 25, 'F');
  doc.rect(15, currentY, 180, 25);
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Autres métriques', 20, currentY + 10);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Pages lues: ${dailyRecord.pages_read || 0}`, 20, currentY + 20);
  doc.text(`Formation: ${dailyRecord.training_done ? 'Oui' : 'Non'}`, 120, currentY + 20);
  
  currentY += 35;
  
  // Tasks section
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(`Tâches (${tasks.filter(t => t.completed).length}/${tasks.length} terminées)`, 20, currentY);
  
  currentY += 10;
  
  if (tasks.length > 0) {
    // Table header
    doc.setFillColor(229, 231, 235);
    doc.rect(15, currentY, 180, 8, 'F');
    doc.rect(15, currentY, 120, 8); // Task column
    doc.rect(135, currentY, 30, 8); // Duration column
    doc.rect(165, currentY, 15, 8); // Priority column
    doc.rect(180, currentY, 15, 8); // Status column
    
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text('Tâche', 20, currentY + 5);
    doc.text('Durée', 140, currentY + 5);
    doc.text('Priorité', 168, currentY + 5);
    doc.text('Statut', 183, currentY + 5);
    
    currentY += 8;
    
    tasks.forEach((task, index) => {
      if (currentY > 250) {
        doc.addPage();
        currentY = 20;
      }
      
      // Alternate row colors
      if (index % 2 === 0) {
        doc.setFillColor(248, 250, 252);
        doc.rect(15, currentY, 180, 8, 'F');
      }
      
      doc.rect(15, currentY, 120, 8);
      doc.rect(135, currentY, 30, 8);
      doc.rect(165, currentY, 15, 8);
      doc.rect(180, currentY, 15, 8);
      
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      
      const taskTitle = task.title.length > 50 ? task.title.substring(0, 50) + '...' : task.title;
      doc.text(taskTitle, 17, currentY + 5);
      doc.text(`${task.duration_minutes}min`, 140, currentY + 5);
      doc.text(task.priority, 170, currentY + 5);
      doc.text(task.completed ? '✓' : '○', 185, currentY + 5);
      
      currentY += 8;
    });
  } else {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'italic');
    doc.text('Aucune tâche enregistrée', 20, currentY + 10);
    currentY += 20;
  }
  
  currentY += 10;
  
  // Check if we need a new page
  if (currentY > 200) {
    doc.addPage();
    currentY = 20;
  }
  
  // Appointments section - split into honored and non-honored
  const sectionWidth = 85;
  
  // Honored Appointments
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Rendez-vous honorés', 20, currentY);
  
  // Non-honored Appointments
  doc.text('Rendez-vous non honorés', 110, currentY);
  
  currentY += 10;
  
  // Draw boxes
  const boxHeight = 60;
  doc.rect(15, currentY, sectionWidth, boxHeight);
  doc.rect(105, currentY, sectionWidth, boxHeight);
  
  // Honored appointments content
  let honoredY = currentY + 8;
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  
  const honoredAppointments = appointments.filter(apt => apt.honored);
  if (honoredAppointments.length > 0) {
    honoredAppointments.forEach((appointment) => {
      if (honoredY < currentY + boxHeight - 5) {
        const text = `${appointment.time} - ${appointment.title}`;
        const splitText = doc.splitTextToSize(text, sectionWidth - 10);
        doc.text(splitText, 18, honoredY);
        honoredY += splitText.length * 4 + 2;
      }
    });
  } else {
    doc.setFont('helvetica', 'italic');
    doc.text('Aucun RDV honoré', 18, honoredY);
  }
  
  // Non-honored appointments content
  let nonHonoredY = currentY + 8;
  doc.setFont('helvetica', 'normal');
  
  const nonHonoredAppointments = appointments.filter(apt => !apt.honored);
  if (nonHonoredAppointments.length > 0) {
    nonHonoredAppointments.forEach((appointment) => {
      if (nonHonoredY < currentY + boxHeight - 5) {
        const text = `${appointment.time} - ${appointment.title}`;
        const splitText = doc.splitTextToSize(text, sectionWidth - 10);
        doc.text(splitText, 108, nonHonoredY);
        nonHonoredY += splitText.length * 4 + 2;
      }
    });
  } else {
    doc.setFont('helvetica', 'italic');
    doc.text('Aucun RDV non honoré', 108, nonHonoredY);
  }
  
  currentY += boxHeight + 15;
  
  // Contacts section
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Contacts', 20, currentY);
  
  currentY += 10;
  doc.rect(15, currentY, 180, 40);
  
  let contactY = currentY + 8;
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  
  if (contacts.length > 0) {
    contacts.forEach((contact) => {
      if (contactY < currentY + 35) {
        const status = contact.called ? '✓' : '○';
        const text = `${status} ${contact.name}${contact.phone ? ` (${contact.phone})` : ''}`;
        const splitText = doc.splitTextToSize(text, 170);
        doc.text(splitText, 18, contactY);
        contactY += splitText.length * 4 + 2;
      }
    });
  } else {
    doc.setFont('helvetica', 'italic');
    doc.text('Aucun contact', 18, contactY);
  }
  
  // Footer
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(128, 128, 128);
  doc.text('Généré par TODODAY - Votre assistant de productivité quotidienne', 105, 285, { align: 'center' });
  
  return doc;
};

export const generateDataExportPDF = (userData: any, userName: string) => {
  const doc = new jsPDF();
  
  // Header
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, 210, 40, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('TODODAY - Export de données', 105, 20, { align: 'center' });
  
  doc.setFontSize(12);
  doc.text(`Utilisateur: ${userName}`, 105, 30, { align: 'center' });
  
  doc.setTextColor(0, 0, 0);
  
  let currentY = 60;
  
  // Summary statistics
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Résumé des données', 20, currentY);
  
  currentY += 15;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  
  const stats = userData.statistics || {};
  doc.text(`Jours actifs: ${stats.total_days_active || 0}`, 20, currentY);
  doc.text(`Tâches terminées: ${stats.total_tasks_completed || 0}`, 20, currentY + 7);
  doc.text(`Pages lues: ${stats.total_pages_read || 0}`, 20, currentY + 14);
  doc.text(`Revenus totaux: ${(stats.total_income_fcfa || 0).toLocaleString()} FCFA`, 20, currentY + 21);
  doc.text(`Score de productivité: ${Math.round(stats.productivity_score || 0)}%`, 20, currentY + 28);
  
  currentY += 45;
  
  // Daily records summary
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Fiches journalières', 20, currentY);
  
  currentY += 10;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  
  const dailyRecords = userData.daily_records || [];
  doc.text(`Nombre total de fiches: ${dailyRecords.length}`, 20, currentY);
  
  if (dailyRecords.length > 0) {
    const firstRecord = new Date(dailyRecords[dailyRecords.length - 1]?.date).toLocaleDateString('fr-FR');
    const lastRecord = new Date(dailyRecords[0]?.date).toLocaleDateString('fr-FR');
    doc.text(`Période: du ${firstRecord} au ${lastRecord}`, 20, currentY + 7);
  }
  
  currentY += 25;
  
  // Export info
  doc.setFillColor(240, 253, 244);
  doc.rect(15, currentY, 180, 30, 'F');
  doc.rect(15, currentY, 180, 30);
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Informations d\'export', 20, currentY + 10);
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Date d'export: ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}`, 20, currentY + 20);
  doc.text('Format: PDF (Résumé) + JSON (Données complètes)', 20, currentY + 27);
  
  // Footer
  doc.setFontSize(8);
  doc.setTextColor(128, 128, 128);
  doc.text('TODODAY - Vos données sont précieuses et sécurisées', 105, 285, { align: 'center' });
  
  return doc;
};