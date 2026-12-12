---
id: submuestreo-y-sobremuestreo
titulo: Submuestreo y sobremuestreo
titulo_en: Undersampling and oversampling
alias:
  - remuestreo de clases
  - random undersampling
  - random oversampling
  - balanceo de clases
modulo: 12
submodulo: '12.4'
orden: 2
nivel: intermedio
prerrequisitos:
  - desbalance-de-clases
etiquetas:
  - desbalance
  - remuestreo
  - clasificación
  - calibración
resumen: >
  Submuestrear elimina al azar filas de la clase mayoritaria y sobremuestrear duplica al azar filas de la
  minoritaria, hasta equilibrar las clases en el entrenamiento. Mueven la frontera y descalibran las probabilidades.
formula: 'p = \frac{p_s\,r}{p_s\,r + 1 - p_s},\qquad r = \frac{\pi/(1 - \pi)}{\pi_s/(1 - \pi_s)}'
visualizacion:
  componente: DatasetProblemsViz
  parametros:
    modo: remuestreo
    metodo: submuestreo
    proporcion: 0.08
referencias:
  - clave: james-isl
  - clave: murphy
publicado: true
---

## Intuición

Si el modelo ignora la clase rara porque está en minoría, una solución directa es cambiar la proporción de los datos con que aprende. Hay dos formas simples. El **submuestreo** descarta al azar filas de la clase mayoritaria hasta igualar a la minoritaria: con 300 transacciones y 24 fraudes, se conservan los 24 fraudes y 24 legítimas. El **sobremuestreo** hace lo contrario: repite al azar fraudes hasta igualar a las 276 legítimas.

En ambos casos el modelo ve clases equilibradas y su frontera se desplaza hacia la clase mayoritaria: detecta más fraudes a cambio de más falsas alarmas. Cada técnica tiene su costo. El submuestreo tira información: con 24 legítimas, la frontera depende mucho de cuáles quedaron. El sobremuestreo no tira nada, pero repite exactamente los mismos fraudes, y el modelo puede aprender de memoria sus valores. Además, las probabilidades que entrega el modelo dejan de ser probabilidades reales: aprendió en un mundo donde la mitad de las transacciones son fraudes, y hay que corregirlas antes de usarlas como tales.

## Definición

:::definicion[Submuestreo y sobremuestreo aleatorios]
Sean $n_1$ filas de la clase minoritaria y $n_0$ de la mayoritaria.

- **Submuestreo aleatorio:** se eligen al azar, sin reemplazo, $n_1$ filas de las $n_0$ mayoritarias y se descartan las demás.
- **Sobremuestreo aleatorio:** se agregan $n_0 - n_1$ copias de filas minoritarias elegidas al azar con reemplazo.

Si la proporción de positivos pasa de $\pi$ a $\pi_s$ en el entrenamiento, una probabilidad $p_s$ estimada por el modelo se corrige a la proporción real con

$$
p = \frac{p_s\,r}{p_s\,r + 1 - p_s}, \qquad r = \frac{\pi/(1 - \pi)}{\pi_s/(1 - \pi_s)}.
$$
:::

:::nota[Qué significa cada símbolo]
- $n_1$, $n_0$: filas de la clase minoritaria y mayoritaria.
- $\pi$: proporción real de positivos.
- $\pi_s$: proporción de positivos en los datos remuestreados.
- $p_s$: probabilidad que da el modelo entrenado con datos remuestreados.
- $r$: razón entre los momios reales y los del entrenamiento.
- $p$: probabilidad corregida a la proporción real.
:::

## Cómo usar la visualización

Los puntos grises son negativos y los de color, positivos. Al reproducir, el método elegido equilibra las clases poco a poco: en el submuestreo, los negativos descartados se desvanecen; en el sobremuestreo, los duplicados aparecen como anillos alrededor de su original. La línea punteada es la frontera del modelo original y la continua, la del modelo con los datos actuales. Las lecturas comparan sensibilidad, precisión y exactitud balanceada en una muestra de prueba que no se remuestrea.

Experimentos sugeridos: comparar submuestreo y sobremuestreo con la misma proporción; bajar la proporción de positivos a 0.03 y observar cuántos negativos se pierden al submuestrear.

## Ejemplo

Un banco tiene 1000 transacciones con 50 fraudes ($\pi = 0.05$).

1. Submuestreo: se conservan los 50 fraudes y 50 legítimas elegidas al azar; se descartan 900 filas. Ahora $\pi_s = 0.5$.
2. Sobremuestreo: se agregan $950 - 50 = 900$ copias de fraudes; cada fraude aparece en promedio 19 veces. También $\pi_s = 0.5$.
3. El modelo entrenado con $\pi_s = 0.5$ asigna $p_s = 0.6$ a una transacción. La razón es $r = \frac{0.05/0.95}{0.5/0.5} = 0.0526$.
4. Probabilidad corregida: $p = \frac{0.6 \times 0.0526}{0.6 \times 0.0526 + 0.4} = \frac{0.0316}{0.4316} = 0.073$. La transacción no tiene 60 % de probabilidad de ser fraude, sino 7 %.

:::figura[Sobremuestreo de la minoritaria: cada positivo duplicado aparece con un anillo y la frontera se desplaza hacia los negativos, igual que con el submuestreo pero sin descartar filas.]{componente="DatasetProblemsViz"}
```yaml
modo: remuestreo
metodo: sobremuestreo
proporcion: 0.08
```
:::

## Propiedades

- **Ambas técnicas aumentan la sensibilidad y reducen la precisión** en datos con la proporción real.
- **El submuestreo reduce el costo de entrenamiento** y la información disponible; con pocos positivos, deja muy pocas filas.

:::figura[Submuestreo con 3 % de positivos: quedan muy pocas filas para entrenar y la frontera depende de cuáles negativos sobrevivieron.]{componente="DatasetProblemsViz"}
```yaml
modo: remuestreo
metodo: submuestreo
proporcion: 0.03
semilla: 21
```
:::

- **Las probabilidades quedan descalibradas.** El modelo cree que la clase positiva es mucho más frecuente; la corrección de la definición las devuelve a la escala real.

## Errores comunes

- **Remuestrear antes de separar entrenamiento y prueba.** Copias de una misma fila terminan en ambos conjuntos y la evaluación mide memoria, no generalización.
- **Usar las probabilidades del modelo remuestreado como si fueran reales.** Una probabilidad de 0.6 entrenada con clases equilibradas puede ser 0.07 en la población.
- **Sobremuestrear con muy pocos positivos distintos.** Repetir 20 veces los mismos 10 casos hace que el modelo aprenda sus valores exactos.

:::figura[Error de sobremuestrear con muy pocos positivos distintos: con 3 % de positivos, cada uno se repite muchas veces y la frontera se ajusta a esos pocos puntos.]{componente="DatasetProblemsViz"}
```yaml
modo: remuestreo
metodo: sobremuestreo
proporcion: 0.03
semilla: 21
```
:::

## Conexiones

Responden al [[desbalance-de-clases]] y son alternativas a los [[pesos-de-clase]], que logran un efecto parecido sin cambiar los datos, y al [[smote]], que crea positivos nuevos en lugar de copiarlos. La corrección de probabilidades es una aplicación del [[teorema-de-bayes]] y es la misma que se usa ante un [[cambio-de-etiquetas]]. El submuestreo es un muestreo aleatorio simple dentro de la clase mayoritaria.

## Formulario

:::formula[Corrección de probabilidades tras remuestrear]
$$
p = \frac{p_s\,r}{p_s\,r + 1 - p_s}, \qquad r = \frac{\pi/(1 - \pi)}{\pi_s/(1 - \pi_s)}
$$

- $p_s$: probabilidad del modelo remuestreado; $p$: probabilidad corregida.
- $\pi$, $\pi_s$: proporción real y proporción en el entrenamiento remuestreado.
- $r$: razón de momios entre ambas proporciones.
:::

:::formula[Copias necesarias al sobremuestrear]
$$
n_0 - n_1
$$

- $n_0$, $n_1$: filas mayoritarias y minoritarias originales.
:::
