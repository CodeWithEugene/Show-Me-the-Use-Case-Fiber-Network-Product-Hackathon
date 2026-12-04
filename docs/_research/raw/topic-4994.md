# Resumen del #NervosHack (Hackathon)

URL: https://talk.nervos.org/t/resumen-del-nervoshack-hackathon/4994


---
## Post #1 by luisantoniocrag (2020-10-12T04:29:26.724Z)

0_IEctpp2NliP7i9N9875×549 140 KB

Nos complace ofrecerles un resumen de nuestro hackathon más reciente, organizado con equipos que ya están construyendo dentro del ecosistema. Nos complace decir que los comentarios de los desarrolladores durante el hackathon han sido muy positivos y que han producido algunos proyectos impresionantes en poco tiempo.


Sabíamos que dar a los desarrolladores la oportunidad de construir juntos en Nervos conduciría a grandes proyectos.


Estos son los 5 proyectos completados por los equipos durante el hackathon virtual de 10 días:



LeapDAO: Spin DeFi, préstamos de CKB en Nervos.
SECBIT Labs: Clover protocol, un enfoque ligero de zkRollup para Nervos CKB
NerBRos: Pictosis, un marketplace de subastas NFT en Nervos
GrowFi: On-chain info cells para los sUDT
Rebase: Token Bridge, una herramienta de cadena cruzada para transferir DAI en Ethereum hacia Nervos

Al final los ganadores fueron:


1er lugar: Clover protocol del equipo SECBIT, un enfoque ligero de zkRollup para Nervos CKB



  
      drive.google.com
  
  
    


Clover Protocol for CKB.mp4 (video)

Google Drive file.



  
  
    
    
  
  


Clover protocol en GitHub



https://github.com/sec-bit/clover-protocol

2do lugar: Pictosis, por el equipo de NerBRos, un marketplace de subastas NFT en Nervos



  
      drive.google.com
  
  
    


hackathon_sub.mp4 (video)

Google Drive file.



  
  
    
    
  
  


Pictosis on Github:



https://github.com/Pictosis-Development/NFT-Auction
https://github.com/Pictosis-Development/PictoBid
https://github.com/Pictosis-Development/NFT-Account

3er lugar: Spin-DeFi por el equipo de LeapDAO, préstamos de CKB en Nervos



  
      drive.google.com
  
  
    


Hackathon.mp4 (video)

Google Drive file.



  
  
    
    
  
  


Spin-DeFi on Github:



https://github.com/leapdao/nervos-defi

En preparación para el hackathon, varios colaboradores prepararon excelentes tutoriales que capturan los procesos de construcción en CKB en la actualidad. ¡Dales un vistazo!



Dapps con CKB Lecture 1: Introducción (inglés) (chino)
Dapps con CKB Lecture 2: Scripts en cadena con Capsule (chino con subtítulos en inglés)
Dapps con CKB Clase 3: Dapps con Lumos (chino con subtítulos en inglés) Parte 1 Parte 2

Dapps con CKB Lecture 4: Arquitectura Dapp con Lumos (inglés)
Comprensión del script de bloqueo de venta de tokens (inglés)
Tutorial de CKB Studio (inglés)
Tutorial de programación de PW-Core (inglés) (chino)
Cómo desarrollar un CKB Dapp con Keypering (chino con subtítulos en inglés)

Además, hubo una serie de ideas interesantes que surgieron del hackathon:


Desarrollo
Para obtener una plantilla rápida de dApp con un front-end de React + Typecript y un backend de servidor Express que maneja las interacciones de CKB usando Lumos:



https://github.com/tspoff/hello-lumos

La dApp más simple para pw-sdk es un gran lugar para comenzar y maneja la generación de transacciones en el lado del cliente:



https://github.com/lay2dev/simplestdapp

Para un entorno de desarrollo rápido, consulte el nodo gratuito BSN. Proporciona acceso a la red Mainnet y Testnet.



https://github.com/CipherWang/nervos-bsn-proxy

También hay un par de ejemplos de oráculos sobre CKB disponibles:



https://github.com/duanyytop/ckb-oracle-bridge
https://github.com/duanyytop/ckb-band-oracle

Capsule permite escribir pruebas solo para ciertos aspectos de la lógica de verificación de un contrato. Esto permite a un desarrollador construir un contexto con un estado pre-asumido y adaptar ese contexto para tener las propiedades de la lógica, reduciendo el número de pasos para la prueba.


Conceptual
El diseño de sUDT en Nervos es muy diferente al ERC20 en Ethereum. Para los sUDT en Nervos, no es necesario volver a implementar todo el contrato para cada nuevo token. Cada definición de token diferente puede hacer referencia al script de tipo sUDT estándar; un argumento diferente al tipo de script denotará un token sUDT diferente.


Para obtener soporte de sUDT, consulta: https://github.com/ququzone/ckb-udt-cli.


La combinación de transacciones abiertas y computación con estado parece abrir un amplio espacio de diseño. Como dijo Tannr con respecto a los diseños de subasta de para Pictosis, "el no determinismo no es un problema ni siquiera para open tx en CKB, ya que, como resulta, puede confiar en la lógica personalizada del script en el momento de la verificación para garantizar uno de un conjunto de los posibles resultados definidos anteriormente ".


Es un momento emocionante para nuestro proyecto, ya que vemos que más desarrolladores de aplicaciones e infraestructura realmente comienzan a profundizar en la construcción de Nervos. ¡Nos alegra que seas parte de este viaje!

Si desea estar al tanto de eventos futuros como este hackathon, suscríbete al boletín informativo en la parte inferior de http://www.nervos.org.


Para mantenerse actualizado sobre todo lo relacionado con Nervos:


Únete a nuestra comunidad: Discord - GitHub - Foro - Twitter


Esta es una traducción al español por  @luisantoniocrag  y revisada por  @Lalo
