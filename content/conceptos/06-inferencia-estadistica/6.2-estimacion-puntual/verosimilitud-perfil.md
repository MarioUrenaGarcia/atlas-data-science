---
id: verosimilitud-perfil
titulo: Verosimilitud perfil
titulo_en: Profile likelihood
alias:
  - verosimilitud perfilada
  - log-verosimilitud perfil
modulo: 6
submodulo: '6.2'
orden: 32
nivel: avanzado
prerrequisitos:
  - propiedades-asintoticas-del-estimador-de-maxima-verosimilitud
etiquetas:
  - inferencia
  - verosimilitud
  - parámetros de estorbo
  - intervalos
resumen: >
  Para estudiar un parámetro de interés cuando hay otros desconocidos, maximiza la verosimilitud sobre esos
  parámetros de estorbo para cada valor del de interés. Da estimaciones e intervalos para un solo parámetro.
formula: '\ell_p(\psi) = \max_{\lambda}\ \ell(\psi, \lambda) = \ell\big(\psi, \hat{\lambda}(\psi)\big)'
visualizacion:
  componente: LikelihoodLab
  parametros:
    modo: perfil
    n: 12
    mu: 50
    sigma: 8
referencias:
  - clave: wasserman
  - clave: casella-berger
    capitulo: '10'
publicado: true
---

## Intuición

En una muestra normal, la verosimilitud depende de la media $\mu$ y de la desviación $\sigma$: es una superficie sobre un plano. Si solo interesa $\mu$, la desviación es un **parámetro de estorbo**: hay que tomarla en cuenta, pero no se quiere reportar. La verosimilitud perfil la elimina de la manera más favorable posible: para cada valor de $\mu$, busca la $\sigma$ que mejor explica los datos y se queda con esa altura.

Geométricamente, es como recorrer la cresta de una montaña y anotar la altura máxima en cada posición de la dirección que interesa. El resultado es una curva de un solo parámetro, que se usa como una verosimilitud ordinaria: su máximo es el estimador de máxima verosimilitud y la caída desde el máximo da intervalos de confianza aproximados que ya reflejan que $\sigma$ era desconocida.

## Definición

:::definicion[Verosimilitud perfil]
Sea $\ell(\psi, \lambda)$ la log-verosimilitud con parámetro de interés $\psi$ y parámetro de estorbo $\lambda$. La **log-verosimilitud perfil** es
$$
\ell_p(\psi) = \max_\lambda\ \ell(\psi, \lambda) = \ell\big(\psi, \hat{\lambda}(\psi)\big),
$$
donde $\hat{\lambda}(\psi)$ es el maximizador para $\psi$ fijo.
:::

Bajo regularidad, $2\big[\ell_p(\hat{\psi}) - \ell_p(\psi_0)\big]$ tiene distribución aproximada $\chi^2_1$, así que el conjunto $\{\psi : \ell_p(\hat{\psi}) - \ell_p(\psi) \le 1.92\}$ es un intervalo aproximado al 95 %. Para la normal con $\psi = \mu$ y $\lambda = \sigma$:
$$
\hat{\sigma}^2(\mu) = \frac{1}{n}\sum_{i=1}^{n}(x_i - \mu)^2 = \hat{\sigma}^2 + (\bar{x} - \mu)^2,\qquad \ell_p(\mu) = -\frac{n}{2}\log\hat{\sigma}^2(\mu) - \frac{n}{2}.
$$

:::nota[Qué significa cada símbolo]
- $\psi$: parámetro de interés; $\lambda$: parámetro de estorbo; $\psi_0$: valor verdadero.
- $\ell(\psi, \lambda)$: log-verosimilitud conjunta; $\ell_p(\psi)$: log-verosimilitud perfil.
- $\hat{\lambda}(\psi)$: mejor valor del estorbo para $\psi$ fijo; $\hat{\psi}$: maximizador de $\ell_p$.
- $\chi^2_1$: ji cuadrada con un grado de libertad; 1.92: mitad de su cuantil 95 %, 3.84.
- $\mu$, $\sigma$: media y desviación normales; $\hat{\sigma}^2$: varianza con divisor $n$; $\bar{x}$: media muestral.
:::

## Cómo usar la visualización

Doce datos normales con media 50 y desviación 8. A la izquierda, el mapa de la log-verosimilitud en $(\mu, \sigma)$, más oscuro donde es más alta, con la cresta $\hat{\sigma}(\mu)$. A la derecha, la log-verosimilitud perfil, con la línea de corte en $-1.92$ y el intervalo sombreado. Un punto recorre $\mu$ en ambos paneles.

Experimentos sugeridos:

1. Seguir el punto: a medida que $\mu$ se aleja de $\bar{x}$, la cresta sube, porque una media equivocada se compensa con más dispersión, y el perfil baja.
2. Subir $n$ a 100: la montaña y el perfil se estrechan y el intervalo se acorta.
3. Bajar $n$ a 3: el perfil es muy ancho y el intervalo, aun así, resulta demasiado optimista.

## Ejemplo

Cinco mediciones de presión arterial: 48, 52, 55, 45 y 50 (en unidades de laboratorio).

1. $\bar{x} = 50$; suma de cuadrados respecto a la media $4 + 4 + 25 + 25 + 0 = 58$; $\hat{\sigma}^2 = 58/5 = 11.6$.
2. Para $\mu = 53$: $\hat{\sigma}^2(53) = 11.6 + 9 = 20.6$ y $\ell_p(53) - \ell_p(50) = -\tfrac{5}{2}\log(20.6/11.6) = -1.44$, dentro del corte $-1.92$.
3. Intervalo perfil: $\tfrac{5}{2}\log\big(1 + (\bar{x} - \mu)^2/11.6\big) \le 1.92$, es decir, $|\bar{x} - \mu| \le \sqrt{11.6\,(e^{3.84/5} - 1)} = 3.66$: de 46.34 a 53.66.
4. Comparación con el intervalo $t$ exacto: $50 \pm 2.776 \times 3.808/\sqrt{5} = 50 \pm 4.73$, más ancho.

:::figura[Cinco datos normales simulados con media 50: el perfil es ancho y el intervalo de corte 1.92 queda alrededor de la media.]{componente="LikelihoodLab"}
```yaml
modo: perfil
n: 5
mu: 50
sigma: 4
```
:::

## Propiedades

- **El máximo del perfil** es el estimador de máxima verosimilitud de $\psi$.
- **Invariancia:** los intervalos perfil se transforman bien bajo reparametrizaciones de $\psi$, a diferencia de los de Wald.
- **Asimetría permitida:** el intervalo puede ser asimétrico si la verosimilitud lo es.
- **Curvatura:** la curvatura de $\ell_p$ en el máximo da la varianza asintótica de $\hat{\psi}$ teniendo en cuenta el estorbo.

:::figura[Cien datos: la cresta casi no cambia cerca del máximo y el perfil es prácticamente una parábola angosta.]{componente="LikelihoodLab"}
```yaml
modo: perfil
n: 100
mu: 50
sigma: 8
```
:::

## Errores comunes

- **Tratar el perfil como una verosimilitud verdadera con muestras pequeñas.** Ignora la incertidumbre al estimar el estorbo; con pocos datos los intervalos son demasiado estrechos, como muestra el ejemplo frente al intervalo $t$.
- **Confundir perfil con marginal.** El perfil maximiza sobre el estorbo; la verosimilitud marginal integra sobre él.
- **Olvidar que la maximización es para cada valor de $\psi$.** Fijar el estorbo en su estimación global $\hat{\lambda}$ da una curva más estrecha y aún más optimista.

:::figura[Tres datos: el semiancho del intervalo perfil es 1.315 s, frente a 2.484 s del intervalo t exacto con 2 grados de libertad (s es la desviación muestral).]{componente="LikelihoodLab"}
```yaml
modo: perfil
n: 3
mu: 50
sigma: 8
```
:::

## Conexiones

La verosimilitud perfil extiende la [[maxima-verosimilitud]] y la [[log-verosimilitud]] a modelos con parámetros de estorbo. Su justificación son las [[propiedades-asintoticas-del-estimador-de-maxima-verosimilitud]] y su comportamiento bajo transformaciones se relaciona con la [[invariancia-del-estimador-de-maxima-verosimilitud]].

## Formulario

:::formula[Log-verosimilitud perfil]
$$
\ell_p(\psi) = \max_\lambda\ \ell(\psi, \lambda)
$$

- $\psi$: parámetro de interés; $\lambda$: estorbo; $\ell$: log-verosimilitud.
:::

:::formula[Intervalo perfil al 95 %]
$$
\big\{\psi : \ell_p(\hat{\psi}) - \ell_p(\psi) \le 1.92\big\}
$$

- $\hat{\psi}$: maximizador del perfil; 1.92: mitad de 3.84, cuantil 95 % de $\chi^2_1$.
:::

:::formula[Perfil de la media normal]
$$
\ell_p(\mu) = -\frac{n}{2}\log\big(\hat{\sigma}^2 + (\bar{x} - \mu)^2\big) - \frac{n}{2}
$$

- $\mu$: media evaluada; $\hat{\sigma}^2$: varianza con divisor $n$; $\bar{x}$: media muestral; $n$: tamaño.
:::

:::formula[Semiancho del intervalo perfil normal]
$$
|\bar{x} - \mu| \le \sqrt{\hat{\sigma}^2\big(e^{3.84/n} - 1\big)}
$$

- $\bar{x}$: media muestral; $\mu$: valores dentro del intervalo; $\hat{\sigma}^2$: varianza con divisor $n$; $n$: tamaño; $e$: base del logaritmo natural.
:::
