---
id: validacion-cruzada-k-fold
titulo: Validación cruzada k-fold
titulo_en: k-fold cross-validation
alias:
  - validación cruzada
  - k pliegues
  - CV
modulo: 13
submodulo: '13.2'
orden: 26
nivel: basico
prerrequisitos:
  - validacion-por-retencion-hold-out
relaciones:
  - tipo: generaliza
    id: validacion-cruzada-dejando-uno-fuera
etiquetas:
  - pliegues
  - estimación del error
  - selección de modelos
  - remuestreo
  - generalización
resumen: >
  Se dividen los datos en k partes; cada parte se usa una vez para validar mientras las demás entrenan,
  y se promedian los k errores. Aprovecha todos los datos y da una estimación más estable que una sola retención.
formula: '\text{CV}_{(k)} = \frac{1}{k}\sum_{j=1}^{k} \widehat{\text{err}}_j, \qquad \widehat{\text{err}}_j = \frac{1}{|F_j|}\sum_{i \in F_j} L\big(y_i, \hat f_{-j}(\mathbf{x}_i)\big)'
visualizacion:
  componente: CrossValidationViz
  parametros:
    modo: kfold
    valores:
      k: 5
      n: 40
      grado: 3
      ruido: 0.3
    casos:
      - nombre: 'Rendimiento de cultivos'
        descripcion: 'Con 40 parcelas en 5 pliegues, cada parcela se usa una vez para validar y el promedio de los 5 errores estima el error de un modelo nuevo.'
        valores: {k: 5, n: 40, grado: 3, ruido: 0.3}
      - nombre: 'Diez pliegues'
        descripcion: 'Con 10 pliegues cada modelo se entrena con 36 parcelas, más cerca del total; cada error se mide con solo 4 parcelas y el promedio casi no cambia.'
        valores: {k: 10, n: 40, grado: 3, ruido: 0.3}
      - nombre: 'Modelo flexible'
        descripcion: 'Con grado 9 los errores de los pliegues varían mucho entre sí: el modelo es inestable.'
        valores: {k: 5, n: 40, grado: 9, ruido: 0.3}
referencias:
  - clave: james-isl
  - clave: hastie-esl
publicado: true
---

## Intuición

Un agrónomo tiene datos de 40 parcelas y quiere estimar qué tan bien predice su modelo el rendimiento de parcelas nuevas. Si guarda 8 parcelas para prueba, las otras 32 entrenan y las 8 evalúan, pero la estimación depende mucho de qué 8 eligió y desperdicia esas parcelas para el entrenamiento.

La validación cruzada k-fold resuelve ambos problemas rotando. Se dividen las 40 parcelas en 5 grupos de 8, llamados pliegues. Se entrena con 4 pliegues y se valida con el quinto; luego se cambia el pliegue de validación, y así cinco veces. Al final, cada parcela se usó exactamente una vez para validar y cuatro veces para entrenar, y el promedio de los cinco errores es la estimación.

El número de pliegues es un compromiso. Con más pliegues cada modelo se entrena con casi todos los datos, así que la estimación se acerca al error del modelo final, pero hay que entrenar más veces; además, los modelos de cada pliegue se parecen más entre sí, porque comparten casi todo el entrenamiento, y sus errores quedan correlacionados, lo que no reduce la varianza tanto como uno esperaría. En la práctica se usan 5 o 10.

## Definición

:::definicion[Validación cruzada k-fold]
Se dividen al azar los índices $\{1, \dots, n\}$ en $k$ pliegues disjuntos $F_1, \dots, F_k$ de tamaños tan parecidos como sea posible. Para cada $j$, se entrena $\hat f_{-j}$ con los casos fuera de $F_j$ y se calcula
$$
\widehat{\text{err}}_j = \frac{1}{|F_j|}\sum_{i \in F_j} L\big(y_i, \hat f_{-j}(\mathbf{x}_i)\big).
$$
La estimación por validación cruzada es $\text{CV}_{(k)} = \frac{1}{k}\sum_{j=1}^{k} \widehat{\text{err}}_j$.
:::

La desviación entre los $\widehat{\text{err}}_j$ da una idea de la variabilidad, aunque subestima la incertidumbre real, porque los pliegues comparten datos de entrenamiento.

:::nota[Qué representa cada elemento]
- $F_j$ = el grupo de parcelas que se valida en la ronda $j$.
- $\hat f_{-j}$ = el modelo entrenado con las parcelas de los otros pliegues.
- $\text{CV}_{(k)}$ = el error promedio en parcelas que cada modelo no vio.
:::

:::nota[Qué hace cada parámetro]
- **$k$, número de pliegues:** si aumenta, cada modelo se entrena con más datos y la estimación es menos pesimista, a cambio de entrenar más veces.
- **$n$, tamaño de la muestra:** si aumenta, cada pliegue tiene más casos y los errores por pliegue se estabilizan.
- **$d$, grado:** el modelo evaluado; uno flexible da errores por pliegue más dispersos.
- **$\sigma$, ruido:** si aumenta, sube el error y su variabilidad.
:::

:::nota[Qué significa cada símbolo]
- $k$: número de pliegues; $F_j$: índices del pliegue $j$; $|F_j|$: su tamaño.
- $\hat f_{-j}$: modelo entrenado sin el pliegue $j$; $L$: pérdida; $\widehat{\text{err}}_j$: error del pliegue $j$; $\text{CV}_{(k)}$: estimación.
:::

## Cómo usar la visualización

En la pestaña "Pliegues y errores", cada fila es un pliegue y cada columna una parcela, ordenada por su valor de $x$; las celdas naranjas son las de validación en esa ronda. A la derecha, las barras dan el error de cada pliegue, con el pliegue actual resaltado. La pestaña "Ajuste del pliegue actual" muestra el polinomio entrenado sin ese pliegue y, más grandes, los puntos con que se valida. La reproducción avanza de un pliegue al siguiente.

Reproduce y observa que cada parcela queda en naranja una sola vez. Compara el promedio con el error real en el panel. Sube a grado 9 y observa la dispersión de las barras.

## Ejemplo

Con 5 pliegues, los errores cuadráticos medios de validación son $0.12$, $0.09$, $0.15$, $0.11$ y $0.13$.

1. Estimación: $\text{CV}_{(5)} = (0.12 + 0.09 + 0.15 + 0.11 + 0.13)/5 = 0.12$.
2. Desviación entre pliegues: las diferencias con 0.12 son $0$, $-0.03$, $0.03$, $-0.01$ y $0.01$; la desviación estándar es $\sqrt{(0 + 0.0009 + 0.0009 + 0.0001 + 0.0001)/4} \approx 0.022$.
3. Cada modelo se entrenó con 4/5 de los datos; el modelo final, con todos, suele ser un poco mejor, así que 0.12 tiende a ser una estimación algo pesimista.
4. Se entrenaron 5 modelos para obtener la estimación; con 10 pliegues serían 10.
5. Para comparar dos modelos se usan los mismos pliegues para ambos, de modo que las diferencias por pliegue se deban al modelo y no a la división.

:::figura[Diez pliegues: cada modelo se entrena con 36 de 40 parcelas y cada pliegue tiene solo 4 casos de validación, por lo que sus errores varían más.]{componente="CrossValidationViz"}
```yaml
modo: kfold
valores:
  k: 10
  n: 40
  grado: 3
  ruido: 0.3
```
:::

## Propiedades

- **Cada dato valida una vez:** todos los casos contribuyen a la estimación y al entrenamiento.
- **Ligeramente pesimista:** los modelos se entrenan con $(k - 1)n/k$ casos, menos que el modelo final.
- **Varianza:** menor que la de una sola retención del mismo tamaño, pero no se reduce como $1/k$, porque los pliegues comparten entrenamiento.
- **Costo:** requiere entrenar $k$ modelos.
- **Uso típico:** elegir hiperparámetros o modelos comparando sus estimaciones con los mismos pliegues.

:::figura[Ajuste del pliegue actual: al abrir la pestaña del ajuste se ve el polinomio entrenado sin el primer pliegue y, resaltados, los puntos con que se valida.]{componente="CrossValidationViz"}
```yaml
modo: kfold
valores:
  k: 5
  n: 60
  grado: 3
  ruido: 0.3
```
:::

## Errores comunes

- **Elegir el modelo con la CV y reportar esa misma CV como su error.** El mínimo es optimista; para una estimación honesta se usa una prueba aparte o la validación anidada.
- **Preprocesar con todos los datos.** Estandarizar, imputar o seleccionar variables debe hacerse dentro de cada pliegue.
- **Mezclar casos relacionados entre pliegues.** Si hay varios registros del mismo paciente, deben ir al mismo pliegue.
- **Interpretar la desviación entre pliegues como el error estándar.** Subestima la incertidumbre porque los pliegues no son independientes.

:::figura[Modelo flexible: con grado 9 las barras de error de los pliegues difieren mucho; el modelo cambia bastante según qué parcelas ve.]{componente="CrossValidationViz"}
```yaml
modo: kfold
valores:
  k: 5
  n: 40
  grado: 9
  ruido: 0.3
```
:::

## Conexiones

Generaliza la [[validacion-por-retencion-hold-out|validación por retención]] rotando el conjunto de prueba, y con $k = n$ se convierte en la [[validacion-cruzada-dejando-uno-fuera]]. Sus variantes son la [[validacion-cruzada-estratificada|estratificada]], la [[validacion-cruzada-por-grupos|por grupos]] y la [[validacion-cruzada-anidada|anidada]]. Estima la [[generalizacion]] y sirve para detectar el [[sobreajuste-y-subajuste|sobreajuste]].

## Formulario

:::formula[Error de un pliegue]
$$
\widehat{\text{err}}_j = \frac{1}{|F_j|}\sum_{i \in F_j} L\big(y_i, \hat f_{-j}(\mathbf{x}_i)\big)
$$

- $F_j$: pliegue $j$; $\hat f_{-j}$: modelo entrenado sin él; $L$: pérdida.
:::

:::formula[Estimación por validación cruzada]
$$
\text{CV}_{(k)} = \frac{1}{k}\sum_{j=1}^{k} \widehat{\text{err}}_j
$$

- $k$: número de pliegues.
:::

:::formula[Tamaño de entrenamiento]
$$
n_{\text{ent}} \approx \frac{k - 1}{k}\,n
$$

- Número de casos con que se entrena cada uno de los $k$ modelos.
:::
