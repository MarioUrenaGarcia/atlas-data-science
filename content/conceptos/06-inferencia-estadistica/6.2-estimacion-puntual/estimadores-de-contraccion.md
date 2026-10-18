---
id: estimadores-de-contraccion
titulo: Estimadores de contracción
titulo_en: Shrinkage estimators
alias:
  - contracción
  - shrinkage
  - estimador contraído
modulo: 6
submodulo: '6.2'
orden: 34
nivel: avanzado
prerrequisitos:
  - descomposicion-del-ecm-en-sesgo-y-varianza
  - estimadores-insesgados-de-varianza-minima
etiquetas:
  - inferencia
  - contracción
  - sesgo y varianza
  - regularización
resumen: >
  Acercan un estimador hacia un valor de referencia. Introducen sesgo a cambio de reducir la varianza, y
  pueden tener menor error cuadrático medio que el estimador insesgado cuando la referencia es buena.
formula: '\hat{\theta}_c = c\,\hat{\theta} + (1 - c)\,m_0,\qquad 0 \le c \le 1'
visualizacion:
  componente: ShrinkageLab
  parametros:
    modo: contraccion
    c: 0.7
    n: 10
    sigma: 4
    objetivo: 0
referencias:
  - clave: hastie-esl
    capitulo: '3'
  - clave: james-isl
    capitulo: '6'
  - clave: wasserman
publicado: true
---

## Intuición

Un hospital pequeño quiere estimar la estancia media de sus pacientes con solo 9 casos. El promedio de esos 9 casos es insesgado, pero muy variable. Por experiencia de otros hospitales se sabe que las estancias rondan los 5 días. Un **estimador de contracción** combina ambas fuentes: toma el promedio propio y lo acerca hacia 5 en cierta proporción.

Con eso el estimador se vuelve sesgado (salvo que la media verdadera sea exactamente 5) pero mucho menos variable. Si la referencia no está lejos de la verdad, la reducción de varianza pesa más que el sesgo y el error cuadrático medio baja. Si la referencia está muy lejos, ocurre lo contrario. La contracción es una apuesta informada: gana cuando la referencia es buena.

## Definición

:::definicion[Estimador de contracción lineal]
Dados un estimador $\hat{\theta}$ insesgado con varianza $v$ y un valor de referencia $m_0$, el estimador contraído con peso $c \in [0, 1]$ es
$$
\hat{\theta}_c = c\,\hat{\theta} + (1 - c)\,m_0,
$$
con error cuadrático medio
$$
\operatorname{ECM}(\hat{\theta}_c) = c^2 v + (1 - c)^2(\theta - m_0)^2.
$$
:::

Supera al estimador sin contraer ($c = 1$, ECM $v$) exactamente cuando $(\theta - m_0)^2 < v\,(1 + c)/(1 - c)$. El peso que minimiza el ECM es $c^* = (\theta - m_0)^2/\big((\theta - m_0)^2 + v\big)$, que depende del valor desconocido $\theta$; los estimadores de James-Stein y bayesianos empíricos lo estiman con los datos. La regresión ridge y el lazo son formas de contracción de coeficientes hacia cero.

:::nota[Qué significa cada símbolo]
- $\hat{\theta}$: estimador sin contraer; $\hat{\theta}_c$: estimador contraído; $\theta$: valor verdadero.
- $m_0$: valor de referencia u objetivo de la contracción; $c$: peso del estimador original.
- $v$: varianza de $\hat{\theta}$ (para la media, $\sigma^2/n$); $\operatorname{ECM}$: error cuadrático medio.
- $c^*$: peso óptimo.
:::

## Cómo usar la visualización

Se compara, para cada valor posible de la media verdadera $\mu$, el error cuadrático medio de la media muestral (recta horizontal $\sigma^2/n$) con el del estimador contraído hacia 0 (parábola). La franja sombreada es la zona donde la contracción gana. Un punto recorre los valores de $\mu$.

Experimentos sugeridos:

1. Con $c = 0.7$, la contracción gana cerca del objetivo y pierde lejos; el cruce está donde termina la franja.
2. Bajar $c$ a 0.2: la ganancia junto al objetivo es grande, pero la franja se estrecha y la pérdida lejos de él es mayor.
3. Subir $n$ a 200: el eje horizontal se mide en errores estándar, así que la imagen no cambia; la ganancia relativa en el objetivo sigue siendo $1 - c^2$. Lo que cambia son las cifras absolutas: la franja favorable se vuelve muy estrecha en las unidades de los datos.

## Ejemplo

Estancia hospitalaria: $n = 9$ pacientes, $\sigma = 3$ días, media muestral $\bar{x} = 6.2$ y referencia $m_0 = 5$.

1. Varianza de la media: $v = 9/9 = 1$.
2. Con $c = 0.5$: $\hat{\theta}_c = 0.5 \times 6.2 + 0.5 \times 5 = 5.6$ días.
3. Si la media verdadera fuera 6: ECM $= 0.25 \times 1 + 0.25 \times 1^2 = 0.5$, la mitad que el de $\bar{x}$.
4. Zona favorable: $|\theta - 5| < \sqrt{1 \times 1.5/0.5} = 1.73$, es decir, medias verdaderas entre 3.27 y 6.73.
5. Si la media verdadera fuera 8: ECM $= 0.25 + 0.25 \times 9 = 2.5$, peor que 1.

:::figura[El caso del ejemplo: referencia 5, peso 0.5, nueve pacientes con desviación 3.]{componente="ShrinkageLab"}
```yaml
modo: contraccion
c: 0.5
n: 9
sigma: 3
objetivo: 5
```
:::

## Propiedades

- **Compromiso sesgo-varianza:** la varianza baja como $c^2$ y el sesgo crece como $(1 - c)$.
- **Siempre existe algún $c < 1$ mejor que $c = 1$** para cada $\theta$ fijo, porque la derivada del ECM en $c = 1$ es positiva; el problema es que el mejor $c$ depende de $\theta$.
- **Relación bayesiana:** con una inicial normal centrada en $m_0$, la media posterior es un estimador de contracción.
- **Generalización:** ridge contrae coeficientes de regresión hacia cero con peso dado por la penalización.

:::figura[El compromiso visto desde el peso: varianza, sesgo al cuadrado y error cuadrático medio para cada c, con media verdadera 2.]{componente="EstimatorLab"}
```yaml
modo: compromiso
n: 8
theta: 2
sigma: 4
```
:::

## Errores comunes

- **Contraer hacia una referencia arbitraria.** Si $m_0$ está lejos de la verdad, el estimador contraído es peor que el original.
- **Elegir $c$ mirando la verdad desconocida.** El $c^*$ óptimo depende de $\theta$; en la práctica hay que estimarlo o elegirlo por validación.
- **Creer que menor varianza implica mejor estimador.** Importa el error cuadrático medio, que incluye el sesgo.

:::figura[Contracción fuerte, c = 0.3, con 50 datos: la zona favorable es estrecha y fuera de ella el error crece rápido.]{componente="ShrinkageLab"}
```yaml
modo: contraccion
c: 0.3
n: 50
sigma: 4
objetivo: 0
```
:::

## Conexiones

La contracción aplica la [[descomposicion-del-ecm-en-sesgo-y-varianza]] y muestra que los [[estimadores-insesgados-de-varianza-minima]] pueden mejorarse en [[error-cuadratico-medio]] si se acepta sesgo. Su forma más célebre es el [[estimador-de-james-stein]], cuya justificación es la [[paradoja-de-stein]].

## Formulario

:::formula[Estimador contraído]
$$
\hat{\theta}_c = c\,\hat{\theta} + (1 - c)\,m_0
$$

- $\hat{\theta}_c$: estimador contraído; $\hat{\theta}$: estimador original; $c$: peso entre 0 y 1; $m_0$: valor de referencia.
:::

:::formula[Error cuadrático medio]
$$
\operatorname{ECM}(\hat{\theta}_c) = c^2 v + (1 - c)^2(\theta - m_0)^2
$$

- $c$: peso; $v$: varianza de $\hat{\theta}$; $\theta$: valor verdadero; $m_0$: referencia.
:::

:::formula[Zona donde gana la contracción]
$$
(\theta - m_0)^2 < v\,\frac{1 + c}{1 - c}
$$

- $\theta$: valor verdadero; $m_0$: referencia; $v$: varianza de $\hat{\theta}$; válida para $0 \le c < 1$.
:::

:::formula[Peso óptimo]
$$
c^* = \frac{(\theta - m_0)^2}{(\theta - m_0)^2 + v}
$$

- $c^*$: peso que minimiza el ECM; $\theta$, $m_0$, $v$ como arriba; depende de $\theta$, que es desconocido.
:::
