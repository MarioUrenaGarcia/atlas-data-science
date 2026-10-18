---
id: invariancia-del-estimador-de-maxima-verosimilitud
titulo: Invariancia del estimador de máxima verosimilitud
titulo_en: Invariance of the maximum likelihood estimator
alias:
  - principio de invariancia
  - propiedad de invariancia del EMV
modulo: 6
submodulo: '6.2'
orden: 26
nivel: intermedio
prerrequisitos:
  - maxima-verosimilitud
etiquetas:
  - inferencia
  - verosimilitud
  - reparametrización
  - transformaciones
resumen: >
  Si el estimador de máxima verosimilitud de un parámetro es un valor dado, el de cualquier función del
  parámetro es esa función evaluada en el estimador. No hace falta maximizar de nuevo.
formula: '\widehat{g(\theta)}_{\text{MV}} = g(\hat{\theta}_{\text{MV}})'
visualizacion:
  componente: LikelihoodLab
  parametros:
    modo: invariancia
    modelo: bernoulli
    theta: 0.2
    n: 60
    transformacion: momios
referencias:
  - clave: casella-berger
    capitulo: '7'
  - clave: wasserman
publicado: true
---

## Intuición

En una inspección de calidad, 12 de 60 piezas resultan defectuosas y la proporción estimada de defectos es 0.2. Si en lugar de la proporción interesa la razón entre defectuosas y buenas (los momios), la respuesta natural es $0.2/0.8 = 0.25$. La invariancia dice que esa respuesta natural es exactamente la de máxima verosimilitud.

La razón es geométrica. Cambiar de parámetro solo cambia la etiqueta del eje horizontal: cada valor de $p$ corresponde a un valor de los momios, y la verosimilitud de los datos es la misma con cualquiera de las dos etiquetas. El punto más alto de la curva sigue siendo el mismo punto, solo que se nombra de otra manera. Por eso basta estimar una vez y transformar.

## Definición

:::teorema[Invariancia]
Si $\hat{\theta}$ es el estimador de máxima verosimilitud de $\theta$ y $\eta = g(\theta)$, entonces el estimador de máxima verosimilitud de $\eta$ es $\hat{\eta} = g(\hat{\theta})$.
:::

Cuando $g$ es biyectiva, la verosimilitud en el nuevo parámetro es $L^*(\eta) = L(g^{-1}(\eta))$ y su máximo está en $g(\hat{\theta})$. Si $g$ no es biyectiva (por ejemplo $g(\theta) = \theta^2$), se define la **verosimilitud inducida** $L^*(\eta) = \sup_{\theta:\ g(\theta) = \eta} L(\theta)$ y el resultado sigue valiendo.

:::nota[Qué significa cada símbolo]
- $\theta$: parámetro original; $\hat{\theta}$: su estimador de máxima verosimilitud.
- $g$: función del parámetro; $\eta = g(\theta)$: nuevo parámetro; $\hat{\eta}$: su estimador.
- $L$: verosimilitud en $\theta$; $L^*$: verosimilitud en $\eta$; $g^{-1}$: inversa de $g$.
- $\sup$: supremo sobre los $\theta$ con la misma imagen $\eta$.
:::

## Cómo usar la visualización

Se simulan 60 piezas con proporción de defectos 0.2. A la izquierda, la verosimilitud relativa contra $p$; a la derecha, la misma verosimilitud contra los momios $\eta = p/(1 - p)$. Un punto recorre la curva izquierda y su gemelo, a la misma altura, la derecha. Al final, ambos se detienen en los máximos.

Experimentos sugeridos:

1. Comparar las lecturas: la transformación del estimador y el máximo buscado directamente en $\eta$ coinciden.
2. Observar la forma: la curva en los momios es asimétrica aunque la de $p$ sea casi simétrica; el máximo, sin embargo, está donde predice la invariancia.
3. Bajar $n$ a 10: las curvas se ensanchan, pero los máximos siguen correspondiéndose.

## Ejemplo

Control de calidad con 12 piezas defectuosas de 60, modelo de Bernoulli.

1. $\hat{p} = 12/60 = 0.2$.
2. Momios: $\hat{\eta} = 0.2/0.8 = 0.25$, una pieza defectuosa por cada cuatro buenas.
3. Logaritmo de los momios: $\log 0.25 = -1.386$.
4. Varianza de una pieza, $p(1 - p)$: su estimador es $0.2 \times 0.8 = 0.16$.
5. Con duraciones exponenciales cuya tasa estimada es $\hat{\lambda} = 0.25$ por hora, la duración media estimada es $1/0.25 = 4$ horas.

:::figura[Duraciones exponenciales simuladas: la verosimilitud contra la tasa y contra la duración media, su inverso.]{componente="LikelihoodLab"}
```yaml
modo: invariancia
modelo: exponencial
theta: 0.3
n: 20
transformacion: media
```
:::

## Propiedades

- **Vale para cualquier función** $g$, biyectiva o no, usando la verosimilitud inducida.
- **Combinada con el método delta** da el error estándar de $g(\hat{\theta})$: $|g'(\hat{\theta})|\,\operatorname{ee}(\hat{\theta})$.
- **No depende de la parametrización elegida:** dos analistas que parametrizan distinto llegan a estimaciones equivalentes.

:::figura[Conteos de Poisson: el máximo en la escala logarítmica de la tasa es el logaritmo del máximo en la escala original.]{componente="LikelihoodLab"}
```yaml
modo: invariancia
modelo: poisson
theta: 2
n: 15
transformacion: logaritmo
```
:::

## Errores comunes

- **Suponer que la insesgadez también se conserva.** La media muestral es insesgada para la duración media de una exponencial, pero su inverso, $\hat{\lambda} = 1/\bar{X}$, está sesgado para la tasa, porque $\mathbb{E}[1/\bar{X}] \ne 1/\mathbb{E}[\bar{X}]$.
- **Transformar los extremos de un intervalo de Wald y esperar el mismo nivel de aproximación.** El estimador puntual se transforma sin problema; la calidad de la aproximación normal depende de la escala.
- **Creer que todo método de estimación es invariante.** Un estimador insesgado de $\theta$ transformado deja de ser insesgado para $g(\theta)$, y el método de momentos da resultados distintos según los momentos que se igualen.

:::figura[Tasa exponencial 0.5 con muestras de 5: los estimadores de la tasa, inversos de una media insesgada, quedan en promedio por encima del valor verdadero.]{componente="LikelihoodLab"}
```yaml
modo: asintotica
modelo: exponencial
theta: 0.5
n: 5
```
:::

## Conexiones

La invariancia es una propiedad de la [[maxima-verosimilitud]] que se apoya en la [[funcion-de-verosimilitud]]. Junto con el [[metodo-delta]] y las [[propiedades-asintoticas-del-estimador-de-maxima-verosimilitud]] da errores estándar para funciones del parámetro. Contrasta con el [[sesgo-de-un-estimador]], que no se conserva bajo transformaciones no lineales.

## Formulario

:::formula[Invariancia]
$$
\hat{\eta} = g(\hat{\theta})
$$

- $\hat{\theta}$: estimador de máxima verosimilitud de $\theta$; $g$: función; $\hat{\eta}$: estimador de $\eta = g(\theta)$.
:::

:::formula[Verosimilitud inducida]
$$
L^*(\eta) = \sup_{\theta:\ g(\theta) = \eta} L(\theta)
$$

- $L$: verosimilitud original; $L^*$: verosimilitud en el nuevo parámetro $\eta$.
:::

:::formula[Momios de una proporción]
$$
\hat{\eta} = \frac{\hat{p}}{1 - \hat{p}}
$$

- $\hat{p}$: proporción estimada; $\hat{\eta}$: momios estimados.
:::

:::formula[Error estándar por el método delta]
$$
\operatorname{ee}\big(g(\hat{\theta})\big) \approx |g'(\hat{\theta})|\,\operatorname{ee}(\hat{\theta})
$$

- $g'$: derivada de $g$; $\operatorname{ee}$: error estándar.
:::

:::formula[Verosimilitud en el nuevo parámetro, caso biyectivo]
$$
L^*(\eta) = L\big(g^{-1}(\eta)\big)
$$

- $g^{-1}$: inversa de $g$; el máximo de $L^*$ está en $g(\hat{\theta})$.
:::
