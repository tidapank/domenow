import jsPDF from 'jspdf';
import { DailyRecord, Task, Appointment, Contact } from '@/types/database';

export const generatePDF = (
  dailyRecord: DailyRecord, 
  tasks: Task[], 
  appointments: Appointment[], 
  contacts: Contact[], 
  userName: string
) => {
  const doc = new jsPDF();
  
  // Set up the document
  doc.setFont('helvetica');
  
  // Draw the main border
  doc.rect(10, 10, 190, 277);
  
  // Header section with day and times
  const dayName = new Date(dailyRecord.date).toLocaleDateString('fr-FR', { weekday: 'long' });
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(dayName.charAt(0).toUpperCase() + dayName.slice(1), 15, 25);
  
  // Arrival and departure times in header
  doc.setFontSize(10);
  doc.text('H. Arrivée:', 120, 20);
  doc.text('H. Départ:', 160, 20);
  
  doc.setFont('helvetica', 'normal');
  doc.text(dailyRecord.arrival_time || '', 135, 20);
  doc.text(dailyRecord.departure_time || '', 175, 20);
  
  // Tasks table header
  doc.rect(15, 30, 180, 15); // Header row
  doc.rect(15, 30, 120, 15); // "Travail à faire" column
  doc.rect(135, 30, 30, 15); // "Durée prévisible" column
  doc.rect(165, 30, 30, 15); // "Priorité A/B/C/D" column
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('Travail à faire', 75, 40, { align: 'center' });
  doc.text('Durée', 150, 37, { align: 'center' });
  doc.text('prévisible', 150, 42, { align: 'center' });
  doc.text('Priorité', 180, 37, { align: 'center' });
  doc.text('A/B/C/D', 180, 42, { align: 'center' });
  
  // Tasks rows
  let currentY = 45;
  const rowHeight = 9;
  const maxTaskRows = 9;
  
  // Draw task rows
  for (let i = 0; i < Math.max(tasks.length, maxTaskRows); i++) {
    // Draw row borders
    doc.rect(15, currentY, 120, rowHeight); // Task title
    doc.rect(135, currentY, 30, rowHeight); // Duration
    doc.rect(165, currentY, 30, rowHeight); // Priority
    
    if (i < tasks.length) {
      const task = tasks[i];
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      
      // Task title with completion checkbox
      const checkbox = task.completed ? '☑' : '☐';
      doc.text(`${checkbox} ${task.title}`, 17, currentY + 6);
      
      // Duration
      doc.text(`${task.duration_minutes}min`, 150, currentY + 6, { align: 'center' });
      
      // Priority
      doc.text(task.priority, 180, currentY + 6, { align: 'center' });
    }
    
    currentY += rowHeight;
  }
  
  // Daily objective section
  currentY += 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Objectif Journalier:', 15, currentY);
  
  // Draw objective box
  doc.rect(15, currentY + 5, 180, 20);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  
  // Split objective text into lines if too long
  const objective = dailyRecord.daily_objective || '';
  const splitObjective = doc.splitTextToSize(objective, 170);
  doc.text(splitObjective, 17, currentY + 12);
  
  currentY += 35;
  
  // Bottom section with metrics
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  
  // Pages lues and Formation
  doc.text('Pages lues:', 15, currentY);
  doc.text((dailyRecord.pages_read || 0).toString(), 50, currentY);
  
  doc.text('Formation O/N:', 120, currentY);
  doc.text(dailyRecord.training_done ? 'O' : 'N', 165, currentY);
  
  currentY += 10;
  
  // Income
  doc.text('Incomes :', 15, currentY);
  doc.text((dailyRecord.income_fcfa || 0).toString(), 50, currentY);
  
  currentY += 15;
  
  // Appointments and Contacts section
  doc.setFont('helvetica', 'bold');
  doc.text('RENDEZ-VOUS', 15, currentY);
  doc.text('A CONTACTER', 120, currentY);
  
  currentY += 5;
  
  // Draw boxes for appointments and contacts
  const boxHeight = 60;
  doc.rect(15, currentY, 100, boxHeight); // Appointments box
  doc.rect(120, currentY, 75, boxHeight); // Contacts box
  
  // Appointments table headers
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('Heure', 20, currentY + 8);
  doc.text('RDV', 45, currentY + 8);
  doc.text('H', 95, currentY + 8); // Honored column
  
  // Draw appointment rows
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  let appointmentY = currentY + 15;
  
  appointments.forEach((appointment, index) => {
    if (appointmentY < currentY + boxHeight - 5) {
      doc.text(appointment.time, 20, appointmentY);
      const title = appointment.title.length > 15 ? appointment.title.substring(0, 15) + '...' : appointment.title;
      doc.text(title, 45, appointmentY);
      doc.text(appointment.honored ? '✓' : '✗', 95, appointmentY);
      appointmentY += 8;
    }
  });
  
  // Contacts content
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  let contactY = currentY + 8;
  
  contacts.forEach((contact, index) => {
    if (contactY < currentY + boxHeight - 5) {
      const contactText = `${contact.called ? '✓' : '○'} ${contact.name}`;
      const phone = contact.phone ? ` (${contact.phone})` : '';
      const fullText = contactText + phone;
      
      const splitContact = doc.splitTextToSize(fullText, 70);
      doc.text(splitContact, 122, contactY);
      contactY += splitContact.length * 8 + 2;
    }
  });
  
  return doc;
};