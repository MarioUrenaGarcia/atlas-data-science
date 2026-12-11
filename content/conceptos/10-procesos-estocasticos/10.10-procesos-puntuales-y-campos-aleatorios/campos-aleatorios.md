---
id: campos-aleatorios
titulo: Campos aleatorios
titulo_en: Random fields
alias:
  - campo estocástico
  - proceso espacial
  - campo gaussiano
modulo: 10
submodulo: '10.10'
orden: 4
nivel: avanzado
prerrequisitos:
  - procesos-gaussianos-como-procesos-estocasticos
  - estacionariedad-estricta-y-debil
etiquetas:
  - estadística espacial
  - covarianza
  - variograma
  - campos gaussianos
resumen: >
  Colección de variables aleatorias Z(x) indexadas por lugares del espacio, como una superficie aleatoria;
  su estructura se resume con la función de covarianza o el variograma.
formula: 'C(\mathbf{h}) = \operatorname{Cov}\big(Z(\mathbf{x}), Z(\mathbf{x} + \mathbf{h})\big), \qquad \gamma(\mathbf{h}) = \tfrac{1}{2}\operatorname{Var}\big(Z(\mathbf{x} + \mathbf{h}) - Z(\mathbf{x})\big)'
visualizacion:
  componente: RandomField
  parametros:
    tamano: 64
    escala: 5
    pepita: 0
referencias:
  - clave: karlin-taylor
  - clave: murphy
publicado: true
---

## Intuición

La humedad del suelo en una parcela agrícola no es la misma en todos los puntos, pero tampoco cambia al azar de un metro al siguiente: dos sensores a un metro de distancia miden valores parecidos, y dos sensores a un kilómetro casi no se parecen. La humedad forma una superficie con zonas húmedas y secas de cierto tamaño típico.

Un campo aleatorio es el modelo de esa superficie. A cada lugar del espacio se le asigna una variable aleatoria, y lo que hace interesante al modelo es cómo se relacionan las variables de lugares cercanos. Es la generalización de un proceso estocástico cuando el índice no es el tiempo sino una posición en el plano o en el espacio.

La pieza clave es la función de covarianza: cuánto se parecen dos lugares en función de la distancia que los separa. Si la correlación decae lentamente, el campo forma manchas grandes; si decae rápido, el campo se ve granulado. En geoestadística se usa una herramienta equivalente, el variograma, que mide cuánto difieren en promedio los valores a cada distancia y que es la base de la interpolación por kriging.

## Definición

:::definicion[Campo aleatorio]
Un campo aleatorio es una colección $\{Z(\mathbf{x}) : \mathbf{x} \in D\}$ de variables aleatorias indexadas por $D \subseteq \mathbb{R}^d$. Es estacionario de segundo orden si $\mathbb{E}[Z(\mathbf{x})] = \mu$ es constante y $\operatorname{Cov}(Z(\mathbf{x}), Z(\mathbf{x} + \mathbf{h})) = C(\mathbf{h})$ depende solo del desplazamiento $\mathbf{h}$; es isótropo si además $C$ depende solo de $\|\mathbf{h}\|$. El variograma es
$$
\gamma(\mathbf{h}) = \tfrac{1}{2}\operatorname{Var}\big(Z(\mathbf{x} + \mathbf{h}) - Z(\mathbf{x})\big) = C(\mathbf{0}) - C(\mathbf{h}).
$$
:::

Un campo es gaussiano si todos sus vectores $(Z(\mathbf{x}_1), \dots, Z(\mathbf{x}_n))$ son normales multivariados; entonces la media y la covarianza lo determinan. En la visualización se usa la covarianza gaussiana con efecto pepita:
$$
C(h) = (1 - \nu)\, e^{-h^2/(2\ell^2)} + \nu\,\mathbf{1}\{h = 0\}.
$$

:::nota[Qué significa cada símbolo]
- $Z(\mathbf{x})$: valor del campo en el lugar $\mathbf{x}$.
- $D$: dominio espacial; $d$: su dimensión.
- $\mu$: media del campo.
- $\mathbf{h}$: desplazamiento entre dos lugares; $h = \|\mathbf{h}\|$: distancia.
- $C(\mathbf{h})$: función de covarianza; $C(\mathbf{0})$: varianza del campo.
- $\gamma(\mathbf{h})$: variograma (semivariograma).
- $\ell$: longitud de correlación.
- $\nu$: efecto pepita, fracción de la varianza que es ruido independiente.
- $\mathbf{1}\{h = 0\}$: indicadora de distancia cero.
:::

## Cómo usar la visualización

El mapa de colores muestra un campo gaussiano en una rejilla, con un color para los valores bajos y otro para los altos. La animación parte de ruido blanco, celdas independientes, y lo suaviza con una longitud que crece hasta $\ell$: las celdas se funden en manchas cada vez más grandes mientras el ruido de fondo es siempre el mismo. A la derecha, el variograma empírico del campo actual se compara con el teórico; abajo, el perfil del renglón marcado.

Los controles fijan la longitud de correlación y la fracción de ruido independiente.

Experimentos sugeridos:

- Con longitud 5, observa manchas de unas 10 celdas y un variograma que deja de crecer hacia las 12 celdas, en la varianza de la realización.
- Baja la longitud a 1 y verifica que el campo se vuelve granulado y el variograma sube casi de inmediato.
- Sube el ruido independiente a 0.5 y observa el salto del variograma en el origen.

## Ejemplo

La humedad del suelo, estandarizada, se modela como campo gaussiano con media 0, varianza 1 y longitud de correlación $\ell = 5$ celdas de 100 m, es decir 500 m.

1. Correlación entre sensores a 500 m ($h = 5$): $e^{-25/50} = e^{-0.5} = 0.61$.
2. A 1 km ($h = 10$): $e^{-2} = 0.14$; a 1.5 km: $e^{-4.5} = 0.011$.
3. Variograma a 500 m: $\gamma(5) = 1 - 0.61 = 0.39$. La diferencia entre dos sensores tiene varianza $2\gamma = 0.79$.
4. Alcance práctico (correlación 0.05): $h = \ell\sqrt{2\log 20} = 2.45\,\ell = 1.2$ km.
5. Si un sensor marca $z = 1.5$, el valor esperado a 500 m de distancia es $0.61 \cdot 1.5 = 0.91$, con varianza $1 - 0.61^2 = 0.63$.

:::figura[El ejemplo de la humedad: con longitud de correlación 5 celdas, el variograma empírico sigue a 1 - exp(-h²/50) a distancias cortas y deja de crecer hacia las 12 celdas; su meseta es la varianza de esta realización, que con manchas tan grandes puede quedar lejos de 1.]{componente="RandomField"}
```yaml
tamano: 64
escala: 5
pepita: 0
semilla: 14
```
:::

## Propiedades

- **Covarianza definida positiva.** $C$ debe producir matrices de covarianza válidas para cualquier conjunto de lugares; no toda función que decae lo cumple.
- **Variograma y covarianza.** $\gamma(\mathbf{h}) = C(\mathbf{0}) - C(\mathbf{h})$ y tiende a la varianza $C(\mathbf{0})$ cuando la correlación se pierde.
- **Efecto pepita.** Un salto de $\gamma$ en el origen indica error de medición o variación a escala menor que la de muestreo.
- **Suavidad.** El comportamiento de $C$ cerca de 0 determina la suavidad de las realizaciones: la covarianza gaussiana da superficies muy suaves; la exponencial, superficies rugosas.
- **Predicción condicional.** En un campo gaussiano, el valor en un lugar no observado dado los observados es normal, con media lineal en los datos: es el kriging.

:::figura[Propiedad del efecto pepita: un mapa de concentración de plomo en suelo con mitad de la varianza como ruido de medición; el variograma salta a 0.5 desde la primera celda.]{componente="RandomField"}
```yaml
tamano: 64
escala: 4
pepita: 0.5
```
:::

:::figura[Propiedad de suavidad: temperatura superficial del mar con longitud de correlación 1 celda; el campo pierde la correlación casi de una celda a la siguiente.]{componente="RandomField"}
```yaml
tamano: 64
escala: 1
pepita: 0
```
:::

## Errores comunes

- **Tratar las mediciones cercanas como independientes.** Con correlación espacial, cien sensores agrupados aportan mucha menos información que cien independientes.
- **Confiar en la media de un campo con correlación larga.** Si $\ell$ es comparable al tamaño de la región, la media espacial observada puede estar lejos de $\mu$ y el variograma empírico se queda corto.
- **Confundir campo aleatorio con proceso puntual.** En un campo los lugares son fijos y lo aleatorio es el valor; en un proceso puntual lo aleatorio es dónde están los puntos.

:::figura[Error común: correlación larga en una región pequeña. Con longitud de correlación 15 en una rejilla de 48 celdas, la media del campo se aleja de 0 y el variograma empírico no alcanza la varianza.]{componente="RandomField"}
```yaml
tamano: 48
escala: 15
pepita: 0
```
:::

## Conexiones

Extiende los [[procesos-gaussianos-como-procesos-estocasticos|procesos gaussianos]] y la [[estacionariedad-estricta-y-debil|estacionariedad]] del tiempo al espacio, con la [[matriz-de-covarianza]] de cualquier conjunto de lugares como objeto central. Un campo aleatorio puede dirigir la intensidad de un [[proceso-de-cox]], y los [[campos-aleatorios-de-markov-y-modelo-de-ising|campos de Markov]] lo definen a partir de dependencias locales. Su predicción usa la [[distribucion-normal-multivariada]] condicional.

## Formulario

:::formula[Covarianza estacionaria]
$$
C(\mathbf{h}) = \operatorname{Cov}\big(Z(\mathbf{x}), Z(\mathbf{x} + \mathbf{h})\big)
$$

- $C(\mathbf{h})$: covarianza al desplazamiento $\mathbf{h}$.
- $Z(\mathbf{x})$: valor del campo en el lugar $\mathbf{x}$.
- $\mathbf{h}$: desplazamiento entre los dos lugares.
:::

:::formula[Variograma]
$$
\gamma(\mathbf{h}) = \tfrac{1}{2}\operatorname{Var}\big(Z(\mathbf{x} + \mathbf{h}) - Z(\mathbf{x})\big) = C(\mathbf{0}) - C(\mathbf{h})
$$

- $\gamma(\mathbf{h})$: semivariograma.
- $Z$: el campo; $\mathbf{x}$: un lugar; $\mathbf{h}$: desplazamiento.
- $C(\mathbf{0})$: varianza del campo; $C(\mathbf{h})$: covarianza.
:::

:::formula[Covarianza gaussiana con pepita]
$$
C(h) = (1 - \nu)\,e^{-h^2/(2\ell^2)} + \nu\,\mathbf{1}\{h = 0\}
$$

- $C(h)$: covarianza a la distancia $h$.
- $h = \|\mathbf{h}\|$: distancia.
- $\ell$: longitud de correlación.
- $\nu$: fracción de la varianza que es ruido independiente (pepita).
- $\mathbf{1}\{h = 0\}$: indicadora de distancia cero.
:::

:::formula[Variograma empírico]
$$
\hat{\gamma}(h) = \frac{1}{2|N(h)|}\sum_{(i, j) \in N(h)} \big(z_i - z_j\big)^2
$$

- $\hat{\gamma}(h)$: variograma estimado a la distancia $h$.
- $N(h)$: pares de lugares a distancia $h$; $|N(h)|$: su número.
- $(i, j)$: un par de lugares.
- $z_i$, $z_j$: valores observados en esos lugares.
:::

:::formula[Alcance práctico]
$$
h_{0.05} = \ell\sqrt{2\log 20} \approx 2.45\,\ell
$$

- $h_{0.05}$: distancia a la que la correlación baja a 0.05.
- $\ell$: longitud de correlación.
- $\log$: logaritmo natural.
:::
