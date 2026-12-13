---
id: intervalos-basados-en-verosimilitud
titulo: Intervalos basados en verosimilitud
titulo_en: Likelihood-based confidence intervals
alias:
  - intervalo de razón de verosimilitudes
  - intervalo score
modulo: 6
submodulo: '6.3'
orden: 9
nivel: avanzado
prerrequisitos:
  - intervalo-de-confianza
  - propiedades-asintoticas-del-estimador-de-maxima-verosimilitud
etiquetas:
  - inferencia
  - intervalos
  - verosimilitud
  - razón de verosimilitudes
resumen: >
  Construyen intervalos a partir de la verosimilitud: el de Wald usa el error estándar del estimador, el de
  razón de verosimilitudes reúne los valores cuya log-verosimilitud cae menos de 1.92 desde el máximo.
formula: '\Big\{\theta : 2\big[\ell(\hat{\theta}) - \ell(\theta)\big] \le \chi^2_{1,\,1-\alpha}\Big\}'
visualizacion:
  componente: IntervalCoverage
  parametros:
    modo: proporcion
    metodo: verosimilitud
    n: 30
    p: 0.1
referencias:
  - clave: casella-berger
    capitulo: '10'
  - clave: wasserman
  - clave: agresti
publicado: true
---

## Intuición

La log-verosimilitud dice qué valores del parámetro explican bien los datos. Un intervalo natural es el conjunto de valores que no la explican mucho peor que el mejor: los que quedan a menos de cierta distancia vertical del máximo. Eso es el **intervalo de razón de verosimilitudes**. La distancia de corte, 1.92 para 95 %, sale de que el doble de la caída se comporta como una ji cuadrada con un grado de libertad.

Hay otras dos recetas. El **intervalo de Wald** reemplaza la curva por la parábola que tiene su misma curvatura en el máximo, y da el familiar $\hat{\theta} \pm 1.96\,\text{ee}$. El **intervalo score** usa la pendiente en cada valor candidato. Las tres coinciden con muchos datos; con pocos datos o cerca de una frontera, la de razón de verosimilitudes respeta la forma real de la curva y la de Wald puede dar valores imposibles.

## Definición

:::definicion[Tres intervalos asintóticos]
Sea $\ell(\theta)$ la log-verosimilitud con máximo en $\hat{\theta}$ e información observada $J(\hat{\theta})$, y $c = \chi^2_{1,\,1-\alpha}$ ($c = 3.84$ para 95 %).

- **Wald:** $\hat{\theta} \pm z_{1-\alpha/2}/\sqrt{J(\hat{\theta})}$.
- **Razón de verosimilitudes:** $\big\{\theta : 2[\ell(\hat{\theta}) - \ell(\theta)] \le c\big\}$.
- **Score:** $\big\{\theta : U(\theta)^2/(n\,I(\theta)) \le c\big\}$.
:::

Para una proporción binomial, el intervalo score es el de Wilson y el de Wald es el de la ficha de proporciones. El de razón de verosimilitudes no tiene fórmula cerrada y se obtiene numéricamente.

:::nota[Qué significa cada símbolo]
- $\theta$: parámetro; $\hat{\theta}$: estimador de máxima verosimilitud; $\ell$: log-verosimilitud.
- $J(\hat{\theta})$: información observada; $U(\theta)$: score; $I(\theta)$: información de Fisher por observación; $n$: tamaño.
- $\chi^2_{1,\,1-\alpha}$: cuantil de la ji cuadrada con un grado de libertad; $z_{1-\alpha/2}$: cuantil normal.
:::

## Cómo usar la visualización

Intervalos de razón de verosimilitudes para una proporción binomial con $n = 30$ y $p = 0.1$. A la derecha, la cobertura exacta del método para cada $p$. El selector permite comparar con Wald (la aproximación cuadrática) y con Wilson (el intervalo score).

Experimentos sugeridos:

1. Comparar la curva de cobertura de razón de verosimilitudes con la de Wald: cerca de los extremos la de Wald se hunde y la otra no.
2. Cambiar a Wilson: es el intervalo score, con cobertura parecida a la de razón de verosimilitudes.
3. Subir $n$ a 300: los tres métodos se vuelven casi iguales.

## Ejemplo

Un defecto en 20 piezas inspeccionadas, al 95 %.

1. $\ell(p) = \log p + 19\log(1 - p)$, con máximo en $\hat{p} = 0.05$.
2. Razón de verosimilitudes: se buscan los $p$ con $\ell(0.05) - \ell(p) \le 1.92$, lo que da $(0.003,\ 0.202)$.
3. Wald: $0.05 \pm 1.96\sqrt{0.05 \times 0.95/20} = (-0.046,\ 0.146)$, con un extremo negativo imposible.
4. Con cero defectos, la razón de verosimilitudes da $(0,\ 1 - e^{-1.92/20}) = (0,\ 0.092)$, mientras que Wald da el absurdo $(0, 0)$.

:::figura[Veinte piezas con proporción de defectos 0.05, como en el ejemplo: la razón de verosimilitudes mantiene una cobertura alta.]{componente="IntervalCoverage"}
```yaml
modo: proporcion
metodo: verosimilitud
n: 20
p: 0.05
```
:::

## Propiedades

- **Invariancia:** si $g$ es biyectiva, el intervalo de razón de verosimilitudes para $g(\theta)$ es la imagen del intervalo para $\theta$; el de Wald no tiene esta propiedad.
- **Respeta el espacio de parámetros:** nunca incluye valores con verosimilitud cero.
- **Asimetría:** sigue la forma de la verosimilitud.
- **Parámetros de estorbo:** con varios parámetros se usa la verosimilitud perfil.

:::figura[Con un parámetro de estorbo, el intervalo para la media normal sale de la verosimilitud perfil y el mismo corte de 1.92.]{componente="LikelihoodLab"}
```yaml
modo: perfil
n: 12
mu: 20
sigma: 4
```
:::

## Errores comunes

- **Usar Wald cerca de la frontera del espacio de parámetros.** La aproximación cuadrática falla y aparecen extremos imposibles.
- **Confundir el corte 1.92 con 3.84.** El corte de 3.84 se aplica al doble de la caída de la log-verosimilitud; sobre la caída misma es 1.92.
- **Suponer que los tres intervalos coinciden siempre.** Coinciden solo asintóticamente.

:::figura[El intervalo de Wald con los mismos 20 ensayos y p = 0.05: su cobertura exacta queda muy por debajo del 95 %.]{componente="IntervalCoverage"}
```yaml
modo: proporcion
metodo: wald
n: 20
p: 0.05
```
:::

## Conexiones

Estos intervalos se basan en la [[log-verosimilitud]], la [[informacion-observada]] y las [[propiedades-asintoticas-del-estimador-de-maxima-verosimilitud]]. Con parámetros de estorbo se usa la [[verosimilitud-perfil]]. Para una proporción, el intervalo score coincide con el de Wilson de los [[intervalos-para-una-proporcion]].

## Formulario

:::formula[Razón de verosimilitudes]
$$
\big\{\theta : 2[\ell(\hat{\theta}) - \ell(\theta)] \le \chi^2_{1,\,1-\alpha}\big\}
$$

- $\theta$: valores que entran al intervalo; $\ell$: log-verosimilitud; $\hat{\theta}$: maximizador; $1 - \alpha$: nivel de confianza; $\chi^2_{1,\,1-\alpha}$: 3.84 para 95 %.
:::

:::formula[Wald]
$$
\hat{\theta} \pm \frac{z_{1-\alpha/2}}{\sqrt{J(\hat{\theta})}}
$$

- $\hat{\theta}$: estimador de máxima verosimilitud; $J(\hat{\theta})$: información observada en él; $z_{1-\alpha/2}$: cuantil normal; $1 - \alpha$: nivel de confianza.
:::

:::formula[Score]
$$
\Big\{\theta : \frac{U(\theta)^2}{n\,I(\theta)} \le \chi^2_{1,\,1-\alpha}\Big\}
$$

- $\theta$: valor evaluado; $U(\theta)$: score en $\theta$; $I(\theta)$: información de Fisher por observación; $n$: tamaño; $\chi^2_{1,\,1-\alpha}$: cuantil de la ji cuadrada.
:::

:::formula[Cero éxitos en n ensayos]
$$
\Big(0,\ 1 - e^{-\chi^2_{1,\,1-\alpha}/(2n)}\Big)
$$

- $n$: ensayos; $1 - \alpha$: nivel de confianza; $\chi^2_{1,\,1-\alpha}$: cuantil de la ji cuadrada; $e$: base del logaritmo natural; es el intervalo de razón de verosimilitudes cuando no se observa ningún éxito.
:::
