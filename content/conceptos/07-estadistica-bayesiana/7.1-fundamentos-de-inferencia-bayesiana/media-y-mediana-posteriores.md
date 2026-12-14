---
id: media-y-mediana-posteriores
titulo: Media y mediana posteriores
titulo_en: Posterior mean and median
alias:
  - estimador de Bayes
  - esperanza posterior
  - mediana a posteriori
modulo: 7
submodulo: '7.1'
orden: 21
nivel: intermedio
prerrequisitos:
  - estimador-maximo-a-posteriori
relaciones:
  - tipo: contrasta
    id: estimador-maximo-a-posteriori
etiquetas:
  - estimación puntual
  - funciones de pérdida
  - estimador de Bayes
  - asimetría
resumen: >
  Resúmenes puntuales de la posterior que minimizan una pérdida esperada: la media minimiza el error
  cuadrático esperado y la mediana el error absoluto esperado.
formula: '\mathbb{E}[\theta \mid x] = \arg\min_a \mathbb{E}\big[(\theta - a)^2 \mid x\big],\quad \operatorname{med}(\theta \mid x) = \arg\min_a \mathbb{E}\big[|\theta - a| \mid x\big]'
visualizacion:
  componente: SummaryLab
  parametros:
    modo: media-mediana
    familia: gamma
    a: 3
    b: 2
    eje: inundaciones por año λ
    contexto: Tasa anual de inundaciones de una cuenca; con prior Gamma(1, 1) y 2 inundaciones en 1 año, la posterior es Gamma(3, 2).
referencias:
  - clave: casella-berger
  - clave: gelman-bda
  - clave: degroot
publicado: true
---

## Intuición

Una oficina de protección civil debe reportar cuántas inundaciones por año espera en una cuenca. La posterior de la tasa está sesgada a la derecha: los valores bajos son los más creíbles, pero hay una cola de valores altos. ¿Qué número elegir?

Depende de cuánto cuesta equivocarse. Si el costo crece con el cuadrado del error (errores grandes son desproporcionadamente graves), el mejor número es la media posterior, que se deja jalar por la cola. Si el costo es proporcional al error, el mejor número es la mediana, que deja la mitad de la probabilidad a cada lado. Si solo importa acertar exactamente, es la moda.

En una posterior simétrica los tres coinciden. En una sesgada como esta, aparecen en orden: moda 1.0, mediana 1.34 y media 1.5 inundaciones por año. Ninguno es "el correcto" sin especificar la pérdida.

## Definición

:::definicion[Estimador de Bayes]
Dada una función de pérdida $L(\theta, a)$, el estimador de Bayes es la acción $a$ que minimiza la pérdida esperada posterior:
$$
\hat{\theta} = \arg\min_a \mathbb{E}[L(\theta, a) \mid x] = \arg\min_a \int L(\theta, a)\,p(\theta \mid x)\,d\theta.
$$
:::

donde $\theta$ es el parámetro; $a$ es la estimación candidata; $L(\theta, a)$ es la pérdida de estimar $a$ cuando el valor real es $\theta$; $p(\theta \mid x)$ es la posterior.

- Con $L = (\theta - a)^2$: $\hat{\theta} = \mathbb{E}[\theta \mid x]$, y la pérdida mínima es la varianza posterior.
- Con $L = |\theta - a|$: $\hat{\theta}$ es la mediana posterior, el valor $m$ con $P(\theta \le m \mid x) = 1/2$.

**Demostración del primer caso.** $\mathbb{E}[(\theta - a)^2 \mid x] = \operatorname{Var}(\theta \mid x) + (\mathbb{E}[\theta \mid x] - a)^2$, que es mínima cuando $a = \mathbb{E}[\theta \mid x]$.

## Cómo usar la visualización

Arriba está la densidad posterior con la media, la mediana y la moda marcadas. Abajo, para cada estimación $a$ del eje, se dibujan la pérdida cuadrática esperada y la absoluta esperada. Una estimación candidata (ámbar) recorre el eje.

Experimentos sugeridos:

1. Sigue la marca ámbar y observa que la curva cuadrática baja hasta $a = 1.5$ y luego sube.
2. Observa que la curva absoluta tiene su mínimo antes, en $a = 1.34$, la mediana.
3. Compara la forma: la cuadrática es una parábola exacta; la absoluta es más plana cerca del mínimo.

## Ejemplo

Posterior $\lambda \mid x \sim \operatorname{Gamma}(3, 2)$.

1. Media: $3/2 = 1.5$ inundaciones por año. Pérdida cuadrática mínima: $\operatorname{Var} = 3/4 = 0.75$.
2. Mediana: $1.337$, el cuantil 0.5 de la gamma. Pérdida absoluta mínima: $\mathbb{E}|\lambda - 1.337| = 0.659$.
3. Moda: $(3 - 1)/2 = 1.0$.
4. Si se reporta la media cuando la pérdida es absoluta, la pérdida esperada sube de $0.659$ a un valor mayor; la gráfica de abajo lo muestra en $a = 1.5$.

:::figura[Gamma(3, 2): la media minimiza el error cuadrático y la mediana el absoluto]{componente="SummaryLab"}
```yaml
modo: media-mediana
familia: gamma
a: 3
b: 2
eje: inundaciones por año λ
```
:::

## Propiedades

- **Orden en posteriores sesgadas a la derecha.** En las gamma y beta usuales con cola derecha, moda $<$ mediana $<$ media.
- **Invarianza de la mediana.** Si $g$ es creciente, la mediana de $g(\theta)$ es $g$ de la mediana; la media no tiene esa propiedad ($\mathbb{E}[g(\theta)] \neq g(\mathbb{E}[\theta])$ salvo que $g$ sea lineal).
- **Media como promedio ponderado.** En modelos conjugados la media posterior es un promedio del valor a priori y del estimador de los datos.
- **Pérdidas asimétricas.** Con $L = c_1 (a - \theta)$ si $a > \theta$ y $c_2(\theta - a)$ si $a < \theta$, el estimador es el cuantil $c_2/(c_1 + c_2)$: si subestimar cuesta más, conviene un cuantil alto.
- **Admisibilidad.** Los estimadores de Bayes con prior propio y riesgo finito son admisibles.

:::figura[Una posterior simétrica, Beta(20, 20): media, mediana y moda coinciden]{componente="SummaryLab"}
```yaml
modo: media-mediana
familia: beta
a: 20
b: 20
eje: proporción p
```
:::

## Errores comunes

- **Reportar la media sin decir por qué.** En posteriores muy sesgadas la media puede estar en una zona de baja densidad; la mediana suele ser un resumen más estable.
- **Transformar la media.** La media de la tasa no da la media del tiempo entre eventos: $\mathbb{E}[1/\lambda] \neq 1/\mathbb{E}[\lambda]$.
- **Confundir la media posterior con la media de los datos.** La primera incluye el prior; con pocos datos pueden diferir mucho.

## Conexiones

Son estimadores de Bayes bajo la función de pérdida cuadrática y absoluta, mientras que el [[estimador-maximo-a-posteriori]] corresponde a la pérdida 0-1. Resumen la [[distribucion-posterior]] junto con los [[intervalos-creibles]].

## Formulario

:::formula[Estimador de Bayes]
$$
\hat{\theta} = \arg\min_a \int L(\theta, a)\,p(\theta \mid x)\,d\theta
$$
- $L(\theta, a)$: pérdida; $a$: estimación.
- $p(\theta \mid x)$: posterior.
:::

:::formula[Pérdida cuadrática]
$$
\mathbb{E}[(\theta - a)^2 \mid x] = \operatorname{Var}(\theta \mid x) + \big(\mathbb{E}[\theta \mid x] - a\big)^2
$$
- Mínima en $a = \mathbb{E}[\theta \mid x]$, con valor $\operatorname{Var}(\theta \mid x)$.
:::

:::formula[Pérdida absoluta]
$$
\operatorname{med}(\theta \mid x) = m \ \text{con}\ P(\theta \le m \mid x) = \tfrac{1}{2}
$$
- $m$: mediana posterior, minimiza $\mathbb{E}[|\theta - a| \mid x]$.
:::

:::formula[Pérdida lineal asimétrica]
$$
\hat{\theta} = F^{-1}_{\theta \mid x}\!\left(\frac{c_2}{c_1 + c_2}\right)
$$
- $c_1$: costo por unidad de sobreestimación; $c_2$: costo por unidad de subestimación.
- $F^{-1}_{\theta \mid x}$: función cuantil posterior.
:::
