---
id: suavizado-de-laplace
titulo: Suavizado de Laplace
titulo_en: Laplace smoothing
alias:
  - suavizado aditivo
  - regla de sucesión de Laplace
  - suavizado de Lidstone
modulo: 13
submodulo: '13.4'
orden: 10
nivel: basico
prerrequisitos:
  - naive-bayes-multinomial
  - priors-conjugados
etiquetas:
  - Bayes ingenuo
  - estimación de probabilidades
  - conteos cero
  - regularización
resumen: >
  Corrección que suma una cantidad α a cada conteo antes de calcular proporciones, para que ningún evento no
  observado reciba probabilidad cero. Equivale a una distribución a priori de Dirichlet uniforme.
formula: '\hat{p}_j = \frac{n_j + \alpha}{n + \alpha K}, \qquad \alpha = 1 \text{: Laplace}, \quad 0 < \alpha < 1 \text{: Lidstone}'
visualizacion:
  componente: InstanceLab
  parametros:
    modo: texto
    modelo: multinomial
    alfa: 1
    documento: 2
referencias:
  - clave: murphy
  - clave: bishop
publicado: true
---

## Intuición

Si en 80 palabras de mensajes spam nunca apareció "informe", la proporción observada es cero. Usarla tal cual tiene una consecuencia drástica: cualquier mensaje que contenga "informe" tendría probabilidad cero de ser spam, sin importar cuántas palabras de spam traiga. Una sola palabra rara bastaría para decidir. El problema es que no haber visto algo en una muestra finita no significa que sea imposible.

El suavizado de Laplace resuelve esto sumando una cantidad pequeña $\alpha$ a todos los conteos, como si se hubiera visto cada palabra $\alpha$ veces más. Las palabras frecuentes casi no cambian de probabilidad; las nunca vistas pasan de cero a un valor pequeño pero positivo. Con $\alpha = 1$ es la regla de sucesión de Laplace.

Visto desde la estadística bayesiana, el suavizado es la media posterior de una distribución de Dirichlet con todos sus parámetros iguales a $\alpha$: una creencia previa de que todas las palabras son posibles, que los datos van corrigiendo.

## Definición

:::definicion[Suavizado de Laplace]
Para una variable con $K$ valores posibles observados con conteos $n_1, \dots, n_K$ y $n = \sum_j n_j$, la estimación suavizada es
$$
\hat{p}_j = \frac{n_j + \alpha}{n + \alpha K}, \qquad \alpha > 0.
$$
Con $\alpha = 1$ es el suavizado de Laplace; con $0 < \alpha < 1$, de Lidstone; con $\alpha = 0$, la proporción sin suavizar.
:::

Es la media posterior de $\mathbf{p}$ con a priori $\operatorname{Dirichlet}(\alpha, \dots, \alpha)$ y verosimilitud multinomial. Para una variable binaria, $\hat{p} = (m + \alpha)/(n + 2\alpha)$.

:::nota[Qué significa cada símbolo]
- $K$: número de valores posibles, por ejemplo el tamaño del vocabulario.
- $n_j$: conteo del valor $j$; $n$: total de observaciones.
- $\alpha$: cantidad sumada a cada conteo.
- $\hat{p}_j$: probabilidad estimada del valor $j$.
- $m$: número de éxitos en el caso binario.
- $\operatorname{Dirichlet}(\alpha, \dots, \alpha)$: distribución a priori sobre vectores de probabilidades.
:::

## Cómo usar la visualización

Las barras de la izquierda muestran cómo cambian las probabilidades de cada palabra con $\alpha$: con $\alpha = 0$ la palabra "informe" tiene probabilidad cero en spam, y con $\alpha$ mayor las barras se igualan. La animación clasifica el mensaje "gratis oferta reunión informe", que contiene esa palabra.

Se controlan el modelo, el suavizado $\alpha$ y el mensaje.

Experimentos sugeridos:

- Con $\alpha = 0$, observa que al leer "informe" la probabilidad de spam cae a cero.
- Sube $\alpha$ a 0.1 y a 1 y observa cómo la probabilidad de spam deja de ser cero y depende de todas las palabras.
- Sube $\alpha$ a 5 y observa que las probabilidades de las palabras se acercan entre sí y el clasificador se vuelve menos decidido.

## Ejemplo

En una clase, tres palabras aparecieron 3, 0 y 1 veces ($n = 4$, $K = 3$).

1. Sin suavizar: $\hat{p} = (0.75, 0, 0.25)$.
2. Con $\alpha = 1$: $(4/7, 1/7, 2/7) = (0.571, 0.143, 0.286)$.
3. Con $\alpha = 0.1$: denominador $4.3$; $(0.721, 0.023, 0.256)$.
4. Con $\alpha = 10$: denominador $34$; $(0.382, 0.294, 0.324)$, casi uniforme.
5. En el clasificador de spam, el mensaje con "informe" pasa de probabilidad de spam 0 sin suavizar a 0.03 con $\alpha = 0.1$ y a 0.21 con $\alpha = 1$.

:::figura[El ejemplo del mensaje con "informe" y α = 1: la palabra ya no anula la clase spam y la probabilidad final depende de todas las palabras.]{componente="InstanceLab"}
```yaml
modo: texto
modelo: multinomial
alfa: 1
documento: 2
```
:::

## Propiedades

- **Nunca da cero.** Toda probabilidad es al menos $\alpha/(n + \alpha K)$.
- **Desaparece con muchos datos.** Si $n \gg \alpha K$, el efecto es despreciable.
- **Sesgo hacia la uniforme.** Con $\alpha$ grande, todas las probabilidades se acercan a $1/K$.
- **Interpretación bayesiana.** Media posterior con a priori de Dirichlet simétrica.

:::figura[Propiedad de sesgo hacia la uniforme: con α = 5 las probabilidades de las palabras se acercan entre sí y el clasificador queda menos seguro.]{componente="InstanceLab"}
```yaml
modo: texto
modelo: multinomial
alfa: 5
documento: 0
```
:::

## Errores comunes

- **No suavizar en clasificación de textos.** Una palabra nueva anula la clase.
- **Pensar que $\alpha = 1$ siempre es lo mejor.** Con vocabularios grandes, $\alpha = 1$ quita demasiada probabilidad a las palabras observadas; se ajusta por validación cruzada.
- **Suavizar solo las palabras con conteo cero.** Hay que sumar $\alpha$ a todas y ajustar el denominador para que las probabilidades sumen uno.

:::figura[Error común: no suavizar. Con α = 0, la palabra "informe" lleva la probabilidad de spam a cero en cuanto aparece en el mensaje.]{componente="InstanceLab"}
```yaml
modo: texto
modelo: multinomial
alfa: 0
documento: 2
```
:::

## Conexiones

Es indispensable en el [[naive-bayes-multinomial]] y el [[naive-bayes-de-bernoulli]], y se interpreta como la media posterior con [[priors-conjugados]] de Dirichlet, como en las [[distribuciones-conjugadas]]. Es una forma de [[regularizacion-concepto-general|regularización]] de una estimación por proporciones.

## Formulario

:::formula[Suavizado aditivo]
$$
\hat{p}_j = \frac{n_j + \alpha}{n + \alpha K}
$$

- $n_j$: conteo; $n$: total; $K$: valores posibles; $\alpha$: suavizado.
:::

:::formula[Caso binario]
$$
\hat{p} = \frac{m + \alpha}{n + 2\alpha}
$$

- $m$: éxitos; $n$: ensayos.
:::

:::formula[Interpretación bayesiana]
$$
\mathbf{p} \sim \operatorname{Dirichlet}(\alpha, \dots, \alpha) \ \Rightarrow \ \mathbb{E}[p_j \mid \mathbf{n}] = \frac{n_j + \alpha}{n + \alpha K}
$$

- $\mathbf{n}$: vector de conteos observados.
:::
