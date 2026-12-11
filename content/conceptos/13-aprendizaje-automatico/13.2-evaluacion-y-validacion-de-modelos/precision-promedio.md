---
id: precision-promedio
titulo: Precisión promedio
titulo_en: Average precision
alias:
  - AP
  - área bajo la curva precisión-recall
  - AUPRC
modulo: 13
submodulo: '13.2'
orden: 10
nivel: basico
prerrequisitos:
  - curva-precision-recall
relaciones:
  - tipo: contrasta
    id: area-bajo-la-curva-roc-auc
etiquetas:
  - resumen de la curva PR
  - clases desbalanceadas
  - ordenamiento
  - búsqueda
  - detección
resumen: >
  Resumen de la curva precisión-recall: promedia la precisión obtenida cada vez que se encuentra un nuevo
  positivo. Premia los modelos que colocan los positivos al principio del orden.
formula: '\text{AP} = \sum_{k} (R_k - R_{k-1})\,P_k = \frac{1}{n_+}\sum_{k : y_{(k)} = 1} P@k'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: umbral
    metrica: ap
    vista: pr
    valores:
      umbral: 1.5
      separacion: 2.5
      prevalencia: 0.05
      n: 2000
    casos:
      - nombre: 'Búsqueda de transacciones sospechosas'
        descripcion: 'Con 5 % de casos sospechosos y separación 2.5, la precisión promedio es alta pero muy por debajo de 1.'
        valores: {umbral: 1.5, separacion: 2.5, prevalencia: 0.05, n: 2000}
      - nombre: 'Sin información'
        descripcion: 'Sin separación la precisión promedio se acerca a la proporción de positivos, 0.05, no a 0.5 como el AUC.'
        valores: {umbral: 0, separacion: 0, prevalencia: 0.05, n: 2000}
      - nombre: 'Positivos frecuentes'
        descripcion: 'Con 40 % de positivos el mismo modelo tiene una precisión promedio mucho mayor: no es comparable entre prevalencias.'
        valores: {umbral: 1.5, separacion: 2.5, prevalencia: 0.4, n: 2000}
referencias:
  - clave: murphy
  - clave: hastie-esl
publicado: true
---

## Intuición

Un sistema ordena miles de transacciones según qué tan sospechosas parecen y un analista revisa la lista desde arriba. Le conviene que las sospechosas de verdad aparezcan al principio. La precisión promedio mide eso: cada vez que el analista encuentra una transacción sospechosa real, se anota la precisión acumulada hasta ese punto, es decir, qué fracción de lo revisado era sospechoso; al final se promedian esas anotaciones.

Si todas las sospechosas están al principio de la lista, cada anotación vale 1 y el promedio es 1. Si están dispersas al azar, las precisiones acumuladas rondan la proporción de sospechosas y el promedio también. Así, la precisión promedio se parece al área bajo la curva precisión-recall, calculada con escalones en vez de con rectas.

Comparada con el AUC, la precisión promedio es mucho más sensible a lo que ocurre al principio del orden, que es justo donde se concentra la atención cuando los positivos son raros. Por la misma razón depende de la proporción de positivos y no se puede comparar entre problemas con prevalencias distintas.

## Definición

:::definicion[Precisión promedio]
Sean los umbrales ordenados de mayor a menor, con sensibilidad $R_k$ y precisión $P_k$ en el umbral $k$, y $R_0 = 0$. La **precisión promedio** es
$$
\text{AP} = \sum_{k} (R_k - R_{k-1})\,P_k.
$$
Si los casos se ordenan por puntuación y $y_{(k)}$ es la clase del caso en la posición $k$, equivale a
$$
\text{AP} = \frac{1}{n_+}\sum_{k : y_{(k)} = 1} P@k, \qquad P@k = \frac{1}{k}\sum_{j \le k} y_{(j)},
$$
el promedio de la precisión en las posiciones donde aparece cada positivo.
:::

:::nota[Qué representa cada elemento]
- $P@k$ = fracción de transacciones sospechosas entre las primeras $k$ revisadas.
- $R_k - R_{k-1}$ = cuánto aumentó la fracción de sospechosas encontradas en el paso $k$.
- AP = la precisión típica que vive el analista cada vez que encuentra una sospechosa.
:::

:::nota[Qué hace cada parámetro]
- **$d$, separación:** si aumenta, los positivos suben en el orden y la AP se acerca a 1.
- **$\pi$, proporción de positivos:** si disminuye, la AP baja aunque el modelo ordene igual de bien; su valor de referencia es $\pi$.
- **$t$, umbral:** no cambia la AP, que resume todos los umbrales.
:::

:::nota[Qué significa cada símbolo]
- $R_k$, $P_k$: sensibilidad y precisión en el umbral $k$; $n_+$: número de positivos.
- $y_{(k)}$: clase del caso en la posición $k$ del orden; $P@k$: precisión en las primeras $k$ posiciones.
:::

## Cómo usar la visualización

La pestaña "Curva precisión-recall" muestra la curva con el valor de la precisión promedio escrito; el panel y la fórmula lo repiten. Cambiar el umbral solo mueve el punto negro. La línea punteada es la proporción de positivos, el valor al que tiende la AP de un modelo sin información.

Baja la separación a 0 y observa que la AP se acerca a la proporción de positivos. Sube la proporción de positivos y observa cuánto aumenta la AP con el mismo modelo. Compara con el AUC en la pestaña de la curva ROC.

## Ejemplo

Se ordenan ocho transacciones por puntuación; las sospechosas reales están en las posiciones 1, 2, 4 y 6.

1. Al encontrar la primera, en la posición 1: $P@1 = 1/1 = 1$.
2. La segunda, en la posición 2: $P@2 = 2/2 = 1$.
3. La tercera, en la posición 4: $P@4 = 3/4 = 0.75$.
4. La cuarta, en la posición 6: $P@6 = 4/6 \approx 0.667$.
5. $\text{AP} = (1 + 1 + 0.75 + 0.667)/4 \approx 0.854$. Con las mismas ocho transacciones, el AUC es $0.8125$; si las cuatro sospechosas estuvieran en las primeras cuatro posiciones, ambas valdrían 1.

:::figura[Sin información: con separación 0 y 5 % de positivos, la precisión promedio se acerca a 0.05, mientras el AUC queda cerca de 0.5, en esta muestra 0.45.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: ap
vista: pr
valores:
  umbral: 0
  separacion: 0
  prevalencia: 0.05
  n: 2000
```
:::

## Propiedades

- **Rango:** hasta 1 para un orden perfecto; un modelo sin información queda en promedio en $\pi$, y uno que ordena al revés puede quedar por debajo.
- **Sensible al principio del orden:** mover un positivo de la posición 1 a la 50 cambia mucho la AP y poco el AUC.
- **Depende de la prevalencia:** no es comparable entre conjuntos con distinta proporción de positivos.
- **Cálculo con escalones:** usa la precisión en cada punto, sin interpolar, para no sobreestimar el área.
- **Base de MAP:** promediada sobre muchas consultas de un buscador, da la media de la precisión promedio.

:::figura[Positivos frecuentes: con 40 % de positivos el mismo modelo tiene una precisión promedio mucho mayor que con 5 %.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: ap
vista: pr
valores:
  umbral: 1.5
  separacion: 2.5
  prevalencia: 0.4
  n: 2000
```
:::

## Errores comunes

- **Calcularla con el área trapezoidal.** Unir los puntos con rectas sobreestima el valor; se usan escalones.
- **Compararla con el AUC como si estuvieran en la misma escala.** Su valor de referencia es la prevalencia, no 0.5.
- **Comparar AP de problemas con distinta prevalencia.** La diferencia puede deberse solo a la proporción de positivos.
- **Ignorar la variabilidad.** Con pocos positivos, mover uno de lugar cambia mucho la AP.

:::figura[AUC del mismo caso: con 5 % de positivos y separación 2.5, el AUC es cercano a 0.97 mientras la precisión promedio es claramente menor.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: auc
vista: roc
valores:
  umbral: 1.5
  separacion: 2.5
  prevalencia: 0.05
  n: 2000
```
:::

## Conexiones

Resume la [[curva-precision-recall]] y se contrasta con el [[area-bajo-la-curva-roc-auc|AUC]], que resume la curva ROC. Promedia la [[precision]] en cada nivel de [[sensibilidad-o-recall|sensibilidad]]. En sistemas de búsqueda se promedia sobre consultas para obtener la media de la precisión promedio, una de las métricas de ranking.

## Formulario

:::formula[Precisión promedio con umbrales]
$$
\text{AP} = \sum_{k} (R_k - R_{k-1})\,P_k
$$

- $R_k$: sensibilidad en el umbral $k$, con $R_0 = 0$; $P_k$: precisión en ese umbral.
:::

:::formula[Precisión promedio con el orden]
$$
\text{AP} = \frac{1}{n_+}\sum_{k : y_{(k)} = 1} P@k
$$

- $n_+$: número de positivos; $y_{(k)}$: clase en la posición $k$; la suma recorre las posiciones de los positivos.
:::

:::formula[Precisión en las primeras k posiciones]
$$
P@k = \frac{1}{k}\sum_{j=1}^{k} y_{(j)}
$$

- Fracción de positivos entre los primeros $k$ casos del orden.
:::
