import QRCode from 'qrcode'
import { generateQRData } from './utils'

export class QRCodeService {
  // Gerar QR Code para um aluno em uma atividade específica
  static async generateStudentQR(
    matricula: string, 
    atividadeId: string
  ): Promise<string | null> {
    try {
      const qrData = generateQRData(matricula, atividadeId)
      
      const qrCodeDataURL = await QRCode.toDataURL(qrData, {
        width: 256,
        margin: 2,
        color: {
          dark: '#004E98', // Azul da paleta TI
          light: '#FFFFFF'
        },
        errorCorrectionLevel: 'M'
      })
      
      return qrCodeDataURL
    } catch (error) {
      console.error('Erro ao gerar QR Code:', error)
      return null
    }
  }

  // Gerar QR Code como SVG (mais escalável)
  static async generateStudentQRSVG(
    matricula: string, 
    atividadeId: string
  ): Promise<string | null> {
    try {
      const qrData = generateQRData(matricula, atividadeId)
      
      const qrCodeSVG = await QRCode.toString(qrData, {
        type: 'svg',
        width: 256,
        margin: 2,
        color: {
          dark: '#004E98',
          light: '#FFFFFF'
        },
        errorCorrectionLevel: 'M'
      })
      
      return qrCodeSVG
    } catch (error) {
      console.error('Erro ao gerar QR Code SVG:', error)
      return null
    }
  }

  // Gerar múltiplos QR Codes para todas as atividades do aluno
  static async generateAllStudentQRs(
    matricula: string, 
    atividades: { id: string; nome: string }[]
  ): Promise<{ atividadeId: string; nome: string; qrCode: string }[]> {
    const qrCodes: { atividadeId: string; nome: string; qrCode: string }[] = []
    
    for (const atividade of atividades) {
      try {
        const qrCode = await this.generateStudentQR(matricula, atividade.id)
        if (qrCode) {
          qrCodes.push({
            atividadeId: atividade.id,
            nome: atividade.nome,
            qrCode
          })
        }
      } catch (error) {
        console.error(`Erro ao gerar QR para atividade ${atividade.id}:`, error)
      }
    }
    
    return qrCodes
  }

  // Baixar QR Code como imagem
  static downloadQRCode(dataURL: string, filename: string) {
    const link = document.createElement('a')
    link.download = filename
    link.href = dataURL
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // Imprimir QR Code
  static printQRCode(dataURL: string, studentName: string, activityName: string) {
    const printWindow = window.open('', '', 'width=600,height=600')
    if (!printWindow) return

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>QR Code - ${studentName}</title>
          <style>
            body { 
              font-family: Arial, sans-serif; 
              text-align: center; 
              padding: 20px;
              margin: 0;
            }
            .qr-container {
              border: 2px solid #004E98;
              border-radius: 10px;
              padding: 20px;
              margin: 20px auto;
              max-width: 400px;
              background: white;
            }
            .header {
              background: linear-gradient(135deg, #FF6B35 0%, #004E98 100%);
              color: white;
              padding: 15px;
              border-radius: 8px;
              margin-bottom: 20px;
            }
            .qr-code {
              margin: 20px 0;
            }
            .info {
              background: #f8f9fa;
              padding: 15px;
              border-radius: 8px;
              text-align: left;
            }
            .info p {
              margin: 5px 0;
              color: #333;
            }
            .instructions {
              font-size: 12px;
              color: #666;
              margin-top: 15px;
              text-align: center;
            }
            @media print {
              body { margin: 0; }
              .qr-container { break-inside: avoid; }
            }
          </style>
        </head>
        <body>
          <div class="qr-container">
            <div class="header">
              <h2>Semana da TI - UCB</h2>
              <p>QR Code de Presença</p>
            </div>
            
            <div class="qr-code">
              <img src="${dataURL}" alt="QR Code" style="max-width: 200px; height: auto;" />
            </div>
            
            <div class="info">
              <p><strong>Aluno:</strong> ${studentName}</p>
              <p><strong>Atividade:</strong> ${activityName}</p>
              <p><strong>Data:</strong> ${new Date().toLocaleDateString('pt-BR')}</p>
            </div>
            
            <div class="instructions">
              <p>Apresente este QR Code no momento da atividade para registrar sua presença.</p>
              <p>Mantenha este código visível para facilitar a leitura.</p>
            </div>
          </div>
        </body>
      </html>
    `)

    printWindow.document.close()
    printWindow.focus()
    printWindow.print()
    printWindow.close()
  }

  // Validar se um QR Code é válido
  static validateQRCode(qrData: string): boolean {
    try {
      const parsed = JSON.parse(qrData)
      return (
        typeof parsed === 'object' &&
        typeof parsed.matricula === 'string' &&
        typeof parsed.atividadeId === 'string' &&
        typeof parsed.timestamp === 'number'
      )
    } catch {
      return false
    }
  }

  // Gerar QR Code para múltiplas atividades em uma página
  static async generateMultipleQRPage(
    aluno: { nome: string; matricula: string },
    atividades: Array<{ id: string; nome: string; sala: string; horario_inicio: string; horario_fim: string; dia: number; turno: string }>
  ): Promise<string> {
    const qrCodes = await Promise.all(
      atividades.map(async (atividade) => {
        const qrCode = await this.generateStudentQR(aluno.matricula, atividade.id)
        return {
          ...atividade,
          qrCode
        }
      })
    )

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <title>QR Codes - ${aluno.nome}</title>
          <style>
            body { 
              font-family: Arial, sans-serif; 
              padding: 20px;
              margin: 0;
              background: #f8f9fa;
            }
            .header {
              background: linear-gradient(135deg, #FF6B35 0%, #004E98 100%);
              color: white;
              padding: 20px;
              border-radius: 10px;
              text-align: center;
              margin-bottom: 30px;
            }
            .student-info {
              background: white;
              padding: 20px;
              border-radius: 10px;
              margin-bottom: 30px;
              box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            }
            .activities-grid {
              display: grid;
              grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
              gap: 20px;
            }
            .activity-card {
              background: white;
              border: 2px solid #004E98;
              border-radius: 10px;
              padding: 20px;
              text-align: center;
              box-shadow: 0 2px 4px rgba(0,0,0,0.1);
              break-inside: avoid;
            }
            .qr-code {
              margin: 15px 0;
            }
            .activity-info {
              text-align: left;
              background: #f8f9fa;
              padding: 15px;
              border-radius: 8px;
              margin-top: 15px;
            }
            .activity-info p {
              margin: 5px 0;
              font-size: 14px;
            }
            .instructions {
              background: #fff3cd;
              border: 1px solid #ffeaa7;
              color: #856404;
              padding: 15px;
              border-radius: 8px;
              margin-top: 30px;
              text-align: center;
            }
            @media print {
              body { background: white; }
              .activity-card { break-inside: avoid; page-break-inside: avoid; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Semana da TI - UCB</h1>
            <h2>QR Codes de Presença</h2>
          </div>
          
          <div class="student-info">
            <h3>Informações do Aluno</h3>
            <p><strong>Nome:</strong> ${aluno.nome}</p>
            <p><strong>Matrícula:</strong> ${aluno.matricula}</p>
            <p><strong>Data de geração:</strong> ${new Date().toLocaleString('pt-BR')}</p>
          </div>
          
          <div class="activities-grid">
            ${qrCodes.map((atividade, index) => `
              <div class="activity-card">
                <h4>${atividade.nome}</h4>
                ${atividade.qrCode ? `
                  <div class="qr-code">
                    <img src="${atividade.qrCode}" alt="QR Code" style="max-width: 180px; height: auto;" />
                  </div>
                ` : '<p style="color: red;">Erro ao gerar QR Code</p>'}
                <div class="activity-info">
                  <p><strong>Sala:</strong> ${atividade.sala}</p>
                  <p><strong>Horário:</strong> ${atividade.horario_inicio} - ${atividade.horario_fim}</p>
                  <p><strong>Dia:</strong> ${atividade.dia === 1 ? '22/09' : '23/09'} (${atividade.turno})</p>
                </div>
              </div>
            `).join('')}
          </div>
          
          <div class="instructions">
            <h4>Instruções Importantes</h4>
            <p>• Apresente o QR Code correspondente à atividade no momento da presença</p>
            <p>• Mantenha os códigos visíveis e sem dobras para facilitar a leitura</p>
            <p>• Cada QR Code é único para você e para a atividade específica</p>
            <p>• Em caso de problemas, procure um voluntário com sua matrícula</p>
          </div>
        </body>
      </html>
    `
  }
}
