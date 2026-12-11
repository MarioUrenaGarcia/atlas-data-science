---
id: metricas-de-ranking-ndcg-map-mrr
titulo: Métricas de ranking (NDCG, MAP, MRR)
titulo_en: Ranking metrics (NDCG, MAP, MRR)
alias:
  - ganancia acumulada descontada normalizada
  - media de la precisión promedio
  - rango recíproco medio
  - métricas de recuperación de información
modulo: 13
submodulo: '13.2'
orden: 22
nivel: basico
prerrequisitos:
  - precision
relaciones:
  - tipo: relacionado
    id: precision-promedio
etiquetas:
  - buscadores
  - recomendación
  - relevancia graduada
  - posición
  - recuperación de información
resumen: >
  Medidas de la calidad de una lista ordenada. NDCG premia colocar arriba lo más relevante, MAP promedia la
  precisión al encontrar cada documento relevante y MRR solo mira dónde aparece el primero.
formula: '\text{NDCG}@K = \frac{\sum_{i=1}^{K} (2^{rel_i} - 1)/\log_2(i + 1)}{\text{IDCG}@K}, \quad \text{MAP} = \frac{1}{Q}\sum_{q} \text{AP}_q, \quad \text{MRR} = \frac{1}{Q}\sum_{q} \frac{1}{\text{rango}_q}'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: ranking
    relevancias: [3, 3, 2, 2, 1, 1, 0, 0, 0, 0]
    valores:
      ruido: 1
      k: 5
    casos:
      - nombre: 'Buscador de recetas'
        descripcion: 'Con ruido moderado, los documentos muy relevantes suelen quedar arriba y el NDCG medio es alto.'
        valores: {ruido: 1, k: 5}
      - nombre: 'Buscador ruidoso'
        descripcion: 'Con ruido 3 el orden depende mucho menos de la relevancia: al simular 50 consultas el NDCG medio baja a cerca de 0.62; MAP y MRR bajan menos, porque 6 de los 10 documentos son relevantes.'
        valores: {ruido: 3, k: 5}
      - nombre: 'Solo la primera posición'
        descripcion: 'Con K = 1 el NDCG solo mira el primer resultado, que es lo único que ve un usuario apurado.'
        valores: {ruido: 1, k: 1}
referencias:
  - clave: murphy
  - clave: kohavi
publicado: true
---

## Intuición

Un buscador de recetas devuelve diez resultados para "pastel sin horno". El usuario mira los primeros y casi nunca baja hasta el décimo. Un buen buscador no solo debe encontrar recetas relevantes, sino ponerlas arriba, y poner las más relevantes antes que las que solo lo son un poco. Las métricas de clasificación no capturan eso, porque no miran la posición.

La ganancia acumulada descontada suma la relevancia de cada resultado dividida entre una penalización que crece con la posición: una receta excelente en el primer lugar aporta mucho, la misma receta en el décimo aporta poco. Al dividir entre la ganancia del orden ideal se obtiene el NDCG, que vale 1 si el orden es perfecto. La media de la precisión promedio, MAP, ignora los grados de relevancia y se pregunta qué tan pronto aparecen los resultados relevantes. El rango recíproco medio, MRR, solo mira dónde aparece el primer resultado relevante, que es lo que importa cuando el usuario busca una sola respuesta.

Como se calculan por consulta, se promedian sobre muchas consultas para evaluar el sistema.

## Definición

:::definicion[Métricas de ranking]
Para una consulta con resultados ordenados de relevancias $rel_1, rel_2, \dots$:
$$
\text{DCG}@K = \sum_{i=1}^{K} \frac{2^{rel_i} - 1}{\log_2(i + 1)}, \qquad \text{NDCG}@K = \frac{\text{DCG}@K}{\text{IDCG}@K},
$$
donde $\text{IDCG}@K$ es el DCG del orden ideal. Con relevancias binarias, la precisión promedio es $\text{AP} = \frac{1}{m}\sum_{k : rel_k > 0} P@k$, con $m$ el número de relevantes, y el rango recíproco es $1/\text{rango}$ del primer relevante. Sobre $Q$ consultas,
$$
\text{MAP} = \frac{1}{Q}\sum_{q=1}^{Q} \text{AP}_q, \qquad \text{MRR} = \frac{1}{Q}\sum_{q=1}^{Q} \frac{1}{\text{rango}_q}.
$$
:::

:::nota[Qué representa cada elemento]
- $rel_i$ = qué tan útil es la receta en la posición $i$: 3 excelente, 0 irrelevante.
- $\log_2(i + 1)$ = la penalización por aparecer más abajo.
- $\text{IDCG}@K$ = la ganancia que se obtendría con las mejores recetas arriba.
:::

:::nota[Qué hace cada parámetro]
- **$\sigma$, ruido del buscador:** si aumenta, el orden depende menos de la relevancia y las tres métricas bajan.
- **$K$, posiciones evaluadas:** si disminuye, las métricas solo miran la parte alta de la lista, donde se concentra la atención.
:::

:::nota[Qué significa cada símbolo]
- $rel_i$: relevancia en la posición $i$; $K$: número de posiciones evaluadas; $\text{DCG}$, $\text{IDCG}$: ganancia descontada y su valor ideal.
- $P@k$: precisión en las primeras $k$ posiciones; $m$: relevantes; $Q$: número de consultas; $\text{rango}_q$: posición del primer relevante.
:::

## Cómo usar la visualización

La fila de arriba es el orden que devolvió el buscador en la última consulta y la de abajo, el orden ideal; cada casilla muestra la relevancia del documento con un color, y las casillas con borde son las primeras $K$. Cada paso de la reproducción simula una consulta nueva: el buscador puntúa cada documento con su relevancia más ruido. El panel da las métricas de la última consulta y los promedios sobre todas; su precisión promedio se calcula en las primeras $K$ posiciones y divide entre los relevantes encontrados en ellas.

Agrega 50 consultas y observa los promedios. Sube el ruido y compara cuánto baja cada métrica. Baja $K$ a 1 y observa que el NDCG pasa a depender solo del primer resultado.

## Ejemplo

El buscador devuelve cuatro recetas con relevancias $3, 2, 0, 1$; el orden ideal es $3, 2, 1, 0$.

1. $\text{DCG}@4 = \frac{7}{1} + \frac{3}{\log_2 3} + \frac{0}{2} + \frac{1}{\log_2 5} \approx 7 + 1.893 + 0 + 0.431 = 9.323$.
2. $\text{IDCG}@4 = 7 + 1.893 + \frac{1}{2} + 0 = 9.393$, y $\text{NDCG}@4 \approx 0.993$: intercambiar las dos últimas cuesta muy poco.
3. Con el orden $0, 3, 2, 1$, el DCG es $0 + \frac{7}{1.585} + \frac{3}{2} + \frac{1}{2.322} \approx 6.347$ y el NDCG baja a $0.676$: poner un irrelevante arriba cuesta mucho.
4. Con relevancia binaria, el primer orden tiene relevantes en las posiciones 1, 2 y 4: $\text{AP} = (1 + 1 + 3/4)/3 \approx 0.917$, y su rango recíproco es 1.
5. El orden $0, 3, 2, 1$ tiene rango recíproco $1/2$. Si dos consultas tienen rangos recíprocos 1 y 1/2, el MRR es 0.75.

:::figura[Buscador ruidoso: con ruido 3 el orden refleja mucho menos la relevancia; al simular varias consultas, los promedios de NDCG, MAP y MRR caen.]{componente="MetricThreshold"}
```yaml
modo: ranking
relevancias: [3, 3, 2, 2, 1, 1, 0, 0, 0, 0]
valores:
  ruido: 3
  k: 5
```
:::

## Propiedades

- **Rango:** NDCG, AP y rango recíproco están entre 0 y 1, con 1 para el orden perfecto.
- **Peso de la posición:** el descuento logarítmico hace que los primeros lugares importen mucho más que los últimos.
- **Relevancia graduada:** NDCG distingue entre muy relevante y algo relevante; MAP y MRR solo entre relevante y no relevante.
- **Sensibilidad:** MRR solo cambia cuando cambia el primer relevante; MAP considera todos los relevantes.
- **Corte en K:** los tres se suelen reportar truncados en las posiciones que el usuario realmente ve.

:::figura[Solo la primera posición: con K = 1 el NDCG solo mira el primer resultado de cada consulta.]{componente="MetricThreshold"}
```yaml
modo: ranking
relevancias: [3, 3, 2, 2, 1, 1, 0, 0, 0, 0]
valores:
  ruido: 1
  k: 1
```
:::

## Errores comunes

- **Comparar NDCG con distintos K.** Cambiar el corte cambia la escala; se comparan modelos con el mismo $K$.
- **Usar MRR cuando hay muchas respuestas útiles.** Solo mira la primera; un sistema que pone una buena arriba y el resto mal obtiene MRR perfecto.
- **Calcular IDCG con los resultados devueltos en vez de con todos los relevantes.** Si el ideal ignora relevantes que el sistema no encontró, el NDCG se infla.
- **Evaluar con pocas consultas.** Las métricas varían mucho entre consultas; hace falta promediar muchas.

:::figura[Pocos relevantes: con solo dos documentos relevantes entre diez, MRR y MAP dependen de dónde caen esos dos.]{componente="MetricThreshold"}
```yaml
modo: ranking
relevancias: [3, 1, 0, 0, 0, 0, 0, 0, 0, 0]
valores:
  ruido: 1.5
  k: 5
```
:::

## Conexiones

Extienden la [[precision]] y la [[precision-promedio]] a listas ordenadas. Se usan para evaluar buscadores y sistemas de recomendación, con experimentos como los que se diseñan en las pruebas controladas en línea. El descuento logarítmico usa el [[funcion-exponencial-y-logaritmo-natural|logaritmo]] en base 2.

## Formulario

:::formula[Ganancia acumulada descontada]
$$
\text{DCG}@K = \sum_{i=1}^{K} \frac{2^{rel_i} - 1}{\log_2(i + 1)}
$$

- $rel_i$: relevancia del resultado en la posición $i$; $K$: posiciones evaluadas.
:::

:::formula[NDCG]
$$
\text{NDCG}@K = \frac{\text{DCG}@K}{\text{IDCG}@K}
$$

- $\text{IDCG}@K$: DCG del orden ideal, con los resultados de mayor relevancia primero.
:::

:::formula[MAP y MRR]
$$
\text{MAP} = \frac{1}{Q}\sum_{q=1}^{Q} \text{AP}_q, \qquad \text{MRR} = \frac{1}{Q}\sum_{q=1}^{Q} \frac{1}{\text{rango}_q}
$$

- $Q$: consultas; $\text{AP}_q$: precisión promedio de la consulta $q$; $\text{rango}_q$: posición del primer resultado relevante.
:::
