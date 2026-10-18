---
id: cambio-en-la-distribucion-de-datos
titulo: Cambio en la distribución de datos
titulo_en: Dataset shift
alias:
  - dataset shift
  - distribution shift
  - desplazamiento de la distribución
  - cambio de distribución entre entrenamiento y producción
modulo: 12
submodulo: '12.4'
orden: 9
nivel: intermedio
prerrequisitos:
  - particion-en-entrenamiento-validacion-y-prueba
  - probabilidad-condicional
etiquetas:
  - producción
  - generalización
  - distribución conjunta
  - monitoreo
resumen: >
  Hay cambio en la distribución de datos cuando la distribución conjunta de entradas y respuesta en producción difiere
  de la del entrenamiento. Según qué parte cambie, se habla de cambio de covariables, de etiquetas o de concepto.
formula: 'p_{\text{prod}}(\mathbf{x}, y) \ne p_{\text{ent}}(\mathbf{x}, y)'
visualizacion:
  componente: DatasetProblemsViz
  parametros:
    modo: tipos
    cambio: concepto
    intensidad: 1.5
referencias:
  - clave: murphy
  - clave: james-isl
publicado: true
---

## Intuición

Toda la evaluación de un modelo descansa en un supuesto silencioso: los datos de mañana se parecerán a los de entrenamiento. La partición en entrenamiento y prueba estima bien el desempeño solo si la prueba representa al mundo en que se usará el modelo. Cuando el mundo cambia, la estimación deja de valer.

Un modelo que detecta correos fraudulentos se entrenó el año pasado. Este año pueden pasar tres cosas distintas. Puede cambiar **quién escribe**: llegan correos de otros países, con otro vocabulario, pero un fraude se reconoce igual que antes; eso es un cambio de covariables. Puede cambiar **cuántos fraudes hay**: una campaña masiva duplica su proporción, aunque cada fraude se vea como antes; eso es un cambio de etiquetas. O puede cambiar **qué significa** un correo: los estafadores imitan ahora el estilo de los bancos y un mismo texto que antes era legítimo ahora es fraude; eso es una deriva de concepto. Distinguir los tres importa porque cada uno se detecta y se corrige de manera diferente.

## Definición

:::definicion[Cambio en la distribución de datos]
Sean $p_{\text{ent}}(\mathbf{x}, y)$ y $p_{\text{prod}}(\mathbf{x}, y)$ las distribuciones conjuntas de entradas y respuesta en entrenamiento y en producción. Hay **cambio en la distribución** si

$$
p_{\text{prod}}(\mathbf{x}, y) \ne p_{\text{ent}}(\mathbf{x}, y).
$$

Como la conjunta se factoriza de dos maneras,

$$
p(\mathbf{x}, y) = p(\mathbf{x})\,p(y \mid \mathbf{x}) = p(y)\,p(\mathbf{x} \mid y),
$$

se distinguen tres casos según el factor que permanece fijo:

- **Cambio de covariables:** cambia $p(\mathbf{x})$ y no cambia $p(y \mid \mathbf{x})$.
- **Cambio de etiquetas:** cambia $p(y)$ y no cambia $p(\mathbf{x} \mid y)$.
- **Deriva de concepto:** cambia $p(y \mid \mathbf{x})$; puede o no cambiar $p(\mathbf{x})$.
:::

:::nota[Qué significa cada símbolo]
- $\mathbf{x}$: vector de entradas; $y$: respuesta o clase.
- $p_{\text{ent}}$, $p_{\text{prod}}$: distribuciones en entrenamiento y en producción.
- $p(\mathbf{x}, y)$: distribución conjunta.
- $p(\mathbf{x})$: distribución de las entradas; $p(y)$: proporción de cada clase.
- $p(y \mid \mathbf{x})$: probabilidad de la respuesta dadas las entradas, lo que el modelo aprende.
- $p(\mathbf{x} \mid y)$: cómo se ven las entradas dentro de cada clase.
:::

## Cómo usar la visualización

Hay una variable $x$ y dos clases. En entrenamiento las clases son igual de frecuentes y la regla aprendida es "positivo si $x > 0$" (línea vertical). Al reproducir, llegan casos de producción. El panel izquierdo compara $p(x)$ en entrenamiento y producción; el derecho compara $p(y = 1 \mid x)$, con círculos para entrenamiento, cuadros para producción y curvas verdaderas punteadas; las barras comparan la proporción de positivos. El encabezado indica qué factor no cambia. Las lecturas dan la distancia de Kolmogorov-Smirnov entre las $x$ y la exactitud y precisión de la regla en ambos periodos.

Experimentos sugeridos: recorrer los cuatro tipos con intensidad 1.5 y anotar qué panel cambia en cada uno; observar que en la deriva de concepto la distancia entre las $x$ es casi cero y aun así la regla falla.

## Ejemplo

Con intensidad 1.5 y la misma regla $x > 0$ (exactitud 0.836 y precisión 0.823 en entrenamiento):

1. **Sin cambio:** distancia KS 0.025, exactitud 0.829. La prueba representa bien a producción.
2. **Cambio de covariables:** las $x$ se desplazan (KS 0.374) y los positivos pasan a 0.805, pero $p(y \mid x)$ no cambió y la regla sigue siendo la óptima: exactitud 0.876.
3. **Cambio de etiquetas:** los positivos bajan a 0.276. La exactitud casi no cambia (0.827), pero la precisión cae de 0.823 a 0.649: más alertas son falsas.
4. **Deriva de concepto:** las $x$ son iguales (KS 0.028), pero la exactitud cae a 0.680 y la precisión a 0.386. Ningún monitoreo de las entradas lo habría detectado.

:::figura[Cambio de covariables: la distribución de x se desplaza a la derecha, pero los cuadros de producción caen sobre la misma curva p(y = 1 | x).]{componente="DatasetProblemsViz"}
```yaml
modo: tipos
cambio: covariables
intensidad: 1.5
```
:::

:::figura[Cambio de etiquetas: bajan los positivos y, con ellos, la curva de producción se desplaza a la derecha; la precisión de la regla cae.]{componente="DatasetProblemsViz"}
```yaml
modo: tipos
cambio: etiquetas
intensidad: 1.5
```
:::

## Propiedades

- **La factorización indica qué se puede corregir.** Si $p(y \mid \mathbf{x})$ se conserva, basta con reponderar o con un modelo flexible; si se conserva $p(\mathbf{x} \mid y)$, se reajustan las probabilidades con la nueva proporción; si cambia $p(y \mid \mathbf{x})$, hace falta reentrenar con datos nuevos etiquetados.
- **Las entradas se pueden vigilar sin etiquetas; la relación, no.** La [[deteccion-de-deriva]] sobre $p(\mathbf{x})$ es inmediata, pero la deriva de concepto requiere esperar a conocer las respuestas.
- **Sin cambio, entrenamiento y producción coinciden** salvo por el azar del muestreo.

:::figura[Sin cambio: las dos distribuciones de x y las dos nubes de proporciones se superponen; la regla rinde lo mismo en ambos periodos.]{componente="DatasetProblemsViz"}
```yaml
modo: tipos
cambio: ninguno
```
:::

## Errores comunes

- **Suponer que todo cambio en las entradas daña al modelo.** En el cambio de covariables con un modelo bien especificado, la regla puede incluso rendir mejor, como en el ejemplo.
- **Suponer que si las entradas no cambian, el modelo está bien.** La deriva de concepto deja intacta $p(\mathbf{x})$.
- **Vigilar solo la exactitud.** En el cambio de etiquetas la exactitud puede quedar igual mientras la precisión se desploma.

:::figura[Error de vigilar solo las entradas: con deriva de concepto de intensidad 1, la distancia entre las x es mínima (0.045) y la precisión de la regla baja de 0.82 a 0.53.]{componente="DatasetProblemsViz"}
```yaml
modo: tipos
cambio: concepto
intensidad: 1
```
:::

## Conexiones

Los tres casos se estudian por separado en [[cambio-de-covariables]], [[cambio-de-etiquetas]] y [[deriva-de-concepto]], y se vigilan con la [[deteccion-de-deriva]]. Las dos factorizaciones de la conjunta son la [[regla-del-producto]] aplicada en dos órdenes, y el paso de una a otra es el [[teorema-de-bayes]]. Un cambio en la distribución vuelve inválida la estimación de la [[particion-en-entrenamiento-validacion-y-prueba]]; el [[sesgo-de-muestreo-en-conjuntos-de-datos]] es un cambio presente desde el día en que se reunieron los datos.

## Formulario

:::formula[Cambio en la distribución]
$$
p_{\text{prod}}(\mathbf{x}, y) \ne p_{\text{ent}}(\mathbf{x}, y)
$$

- $p_{\text{ent}}$, $p_{\text{prod}}$: distribuciones conjuntas en entrenamiento y producción.
- $\mathbf{x}$: entradas; $y$: respuesta.
:::

:::formula[Dos factorizaciones de la conjunta]
$$
p(\mathbf{x}, y) = p(\mathbf{x})\,p(y \mid \mathbf{x}) = p(y)\,p(\mathbf{x} \mid y)
$$

- $p(\mathbf{x})$, $p(y)$: marginales de entradas y respuesta.
- $p(y \mid \mathbf{x})$: relación que aprende el modelo.
- $p(\mathbf{x} \mid y)$: distribución de las entradas dentro de cada clase.
:::
