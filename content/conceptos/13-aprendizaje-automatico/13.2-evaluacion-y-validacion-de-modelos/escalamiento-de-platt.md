---
id: escalamiento-de-platt
titulo: Escalamiento de Platt
titulo_en: Platt scaling
alias:
  - calibración de Platt
  - calibración sigmoidea
modulo: 13
submodulo: '13.2'
orden: 16
nivel: basico
prerrequisitos:
  - calibracion-y-diagrama-de-confiabilidad
relaciones:
  - tipo: contrasta
    id: regresion-isotonica
etiquetas:
  - recalibración
  - función logística
  - puntuaciones
  - probabilidades
  - posprocesamiento
resumen: >
  Método de calibración que transforma las puntuaciones de un clasificador en probabilidades con una curva
  logística de dos parámetros, ajustada por máxima verosimilitud en datos que el modelo no usó al entrenar.
formula: '\hat p(s) = \frac{1}{1 + e^{a s + b}}, \qquad (\hat a, \hat b) = \arg\min_{a, b} \text{LL}'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: calibracion
    modelo: sobreconfiado
    metodo: platt
    valores:
      n: 2000
      bins: 10
    casos:
      - nombre: 'Clasificador de imágenes sobreconfiado'
        descripcion: 'Una red que exagera su seguridad: la curva de Platt comprime las probabilidades hacia el centro y los puntos vuelven a la diagonal.'
        valores: {n: 2000, bins: 10}
      - nombre: 'Pocos datos de calibración'
        descripcion: 'Con 200 casos, la mitad para ajustar, la pendiente estimada sigue cerca de la correcta porque solo hay dos parámetros, pero el desplazamiento y la evaluación con 100 casos son ruidosos: el error de calibración baja poco.'
        valores: {n: 200, bins: 5}
      - nombre: 'Muchos datos'
        descripcion: 'Con 4000 casos la corrección y su evaluación son muy estables.'
        valores: {n: 4000, bins: 10}
referencias:
  - clave: murphy
  - clave: bishop
publicado: true
---

## Intuición

Una máquina de vectores de soporte o una red neuronal producen puntuaciones que ordenan bien los casos, pero esas puntuaciones no son probabilidades confiables: pueden ser números arbitrarios o probabilidades demasiado extremas. El escalamiento de Platt las convierte en probabilidades calibradas con una idea sencilla: ajustar una regresión logística de una sola variable, la puntuación, a los resultados reales.

La curva logística tiene dos parámetros. Uno controla la pendiente: si el modelo es sobreconfiado, la pendiente se reduce y las probabilidades se acercan a 1/2; si es subconfiado, se aumenta. El otro desplaza la curva: corrige un modelo que, en general, predice demasiado o demasiado poco la clase positiva. Como la transformación es creciente, el orden de los casos no cambia, y con él no cambian el AUC ni la curva ROC.

Es indispensable ajustar los dos parámetros con datos que el modelo no usó al entrenar. Sobre los datos de entrenamiento, el modelo ya está sobreajustado y la corrección aprendería ese optimismo.

## Definición

:::definicion[Escalamiento de Platt]
Sea $s_i$ la puntuación de un clasificador para el caso $i$ de un conjunto de calibración con resultados $y_i \in \{0, 1\}$. El escalamiento de Platt define
$$
\hat p(s) = \frac{1}{1 + e^{a s + b}},
$$
y estima $a$ y $b$ minimizando la pérdida logarítmica en el conjunto de calibración:
$$
(\hat a, \hat b) = \arg\min_{a, b} -\sum_{i} \big[y_i \log \hat p(s_i) + (1 - y_i)\log(1 - \hat p(s_i))\big].
$$
:::

Cuando las puntuaciones ya son probabilidades, se aplica a su logaritmo de momios, $s = \log\frac{p}{1 - p}$; entonces $a = -1$ y $b = 0$ dejan las probabilidades sin cambios.

:::nota[Qué representa cada elemento]
- $s$ = la puntuación original del clasificador para una imagen.
- $\hat p(s)$ = la probabilidad calibrada de que la imagen sea de la clase positiva.
- $a$, $b$ = la pendiente y el desplazamiento de la corrección.
:::

:::nota[Qué hace cada parámetro]
- **$a$:** si $\lvert a \rvert$ disminuye, la curva se aplana y las probabilidades se acercan a 1/2, lo que corrige la sobreconfianza; si aumenta, se vuelven más extremas.
- **$b$:** desplaza la curva; corrige un sesgo general hacia una clase.
- **$n$, casos de calibración:** con dos parámetros, basta un conjunto de calibración pequeño.
:::

:::nota[Qué significa cada símbolo]
- $s_i$: puntuación del caso $i$; $y_i$: resultado; $\hat p$: probabilidad calibrada.
- $a$, $b$: parámetros de la logística; $\text{LL}$: pérdida logarítmica; $e$: base del logaritmo natural.
:::

## Cómo usar la visualización

El diagrama de confiabilidad muestra la calibración del modelo después de aplicar la corrección elegida, en la mitad de los datos que no se usó para ajustarla. La curva azul es la propia corrección: transforma cada probabilidad original del eje horizontal en la calibrada del vertical. La fórmula muestra los parámetros ajustados. El panel compara el error de calibración con el del modelo sin corregir. La vista abre con todos los casos de evaluación; con el botón de reinicio, la reproducción los agrega por lotes.

Con el modelo sobreconfiado, alterna entre "sin recalibrar" y Platt y compara los puntos. Observa que la curva de corrección es más plana que la diagonal. Cambia al modelo subconfiado y observa que ahora la curva es más empinada.

## Ejemplo

Platt ajustado en un conjunto de calibración dio $\hat p(s) = 1/(1 + e^{-2s + 0.5})$, es decir, $a = -2$ y $b = 0.5$.

1. Para $s = 1$: $\hat p = 1/(1 + e^{-1.5}) \approx 0.818$.
2. Para $s = 0$: $\hat p = 1/(1 + e^{0.5}) \approx 0.378$; el desplazamiento $b$ hace que una puntuación neutra signifique menos de 1/2.
3. Para $s = -1$: $\hat p = 1/(1 + e^{2.5}) \approx 0.076$.
4. La probabilidad calibrada es exactamente 1/2 cuando $-2s + 0.5 = 0$, en $s = 0.25$.
5. Los casos quedan en el mismo orden que antes: $0.818 > 0.378 > 0.076$, así que el AUC no cambia; solo cambian los valores de las probabilidades.

:::figura[Modelo subconfiado corregido: aquí Platt produce una curva más empinada que la diagonal, que separa las probabilidades hacia 0 y 1.]{componente="MetricThreshold"}
```yaml
modo: calibracion
modelo: subconfiado
metodo: platt
valores:
  n: 2000
  bins: 10
```
:::

## Propiedades

- **Monótona:** conserva el orden de las puntuaciones, por lo que no cambia el AUC.
- **Dos parámetros:** necesita pocos datos de calibración y rara vez sobreajusta.
- **Forma fija:** si la distorsión de las probabilidades no tiene forma logística, Platt solo la corrige en parte; la regresión isotónica es más flexible.
- **Regresión logística en una variable:** se ajusta con los mismos métodos, como Newton-Raphson.
- **Ajuste con suavizado:** Platt propuso reemplazar los 0 y 1 por valores ligeramente interiores para reducir el sobreajuste con pocos datos.

:::figura[Pocos datos de calibración: con 200 casos Platt aún corrige la sobreconfianza, porque solo estima dos números.]{componente="MetricThreshold"}
```yaml
modo: calibracion
modelo: sobreconfiado
metodo: platt
valores:
  n: 200
  bins: 5
```
:::

## Errores comunes

- **Ajustarlo con los datos de entrenamiento.** Las puntuaciones en entrenamiento son optimistas; se necesita un conjunto aparte o validación cruzada.
- **Esperar que mejore el AUC.** Una transformación creciente no cambia el orden.
- **Aplicarlo a cualquier distorsión.** Si la relación entre puntuación y frecuencia no es logística, queda error de calibración.
- **Olvidar que depende de la población.** Si cambia la proporción de positivos, hay que recalibrar.

:::figura[Modelo ya calibrado: aplicar Platt casi no cambia nada; la curva de corrección se queda cerca de la diagonal.]{componente="MetricThreshold"}
```yaml
modo: calibracion
modelo: calibrado
metodo: platt
valores:
  n: 2000
  bins: 10
```
:::

## Conexiones

Corrige la falta de [[calibracion-y-diagrama-de-confiabilidad|calibración]] minimizando la [[perdida-logaritmica]], y se contrasta con la [[regresion-isotonica]], más flexible. Es una regresión logística de una variable, la misma función que da la probabilidad en la [[clasificacion-vs-regresion|clasificación]] binaria. Al ser creciente, no altera la [[curva-roc]].

## Formulario

:::formula[Curva de Platt]
$$
\hat p(s) = \frac{1}{1 + e^{a s + b}}
$$

- $s$: puntuación original; $a$: pendiente; $b$: desplazamiento; $\hat p$: probabilidad calibrada.
:::

:::formula[Ajuste por máxima verosimilitud]
$$
(\hat a, \hat b) = \arg\min_{a, b} -\sum_{i} \big[y_i \log \hat p(s_i) + (1 - y_i)\log(1 - \hat p(s_i))\big]
$$

- $y_i$: resultado del caso $i$ del conjunto de calibración.
:::

:::formula[Punto de probabilidad un medio]
$$
\hat p(s) = \tfrac{1}{2} \iff s = -\frac{b}{a}
$$

- La puntuación en que la probabilidad calibrada vale 1/2.
:::
