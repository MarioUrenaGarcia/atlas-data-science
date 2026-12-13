---
id: campos-aleatorios-de-markov-y-modelo-de-ising
titulo: Campos aleatorios de Markov y modelo de Ising
titulo_en: Markov random fields and the Ising model
alias:
  - campo de Markov
  - modelo de Ising
  - red de Markov
  - Markov random field
modulo: 10
submodulo: '10.10'
orden: 5
nivel: avanzado
prerrequisitos:
  - campos-aleatorios
  - distribucion-estacionaria
etiquetas:
  - campos aleatorios
  - modelos gráficos
  - muestreo de Gibbs
  - transición de fase
resumen: >
  Campo aleatorio en una red en el que cada sitio, dado el resto, depende solo de sus vecinos. El modelo de
  Ising, con espines ±1 que prefieren alinearse, muestra una transición de fase a T = 2.269.
formula: 'P(\boldsymbol{\sigma}) = \frac{1}{Z}\exp\Big(\beta\sum_{\langle i,j\rangle}\sigma_i\sigma_j + \beta h\sum_i \sigma_i\Big), \qquad P(\sigma_i \mid \boldsymbol{\sigma}_{-i}) = P(\sigma_i \mid \sigma_{\partial i})'
visualizacion:
  componente: IsingModel
  parametros:
    tamano: 64
    temperatura: 2.27
    campo: 0
    dinamica: metropolis
    inicial: aleatorio
    barridos: 600
referencias:
  - clave: murphy
  - clave: bishop
  - clave: karlin-taylor
publicado: true
---

## Intuición

Un imán está formado por una enorme cantidad de pequeños momentos magnéticos, los espines, que apuntan hacia arriba o hacia abajo. Cada espín "prefiere" apuntar como sus vecinos inmediatos, y esa preferencia compite con la agitación térmica, que los desordena. A temperatura alta gana el desorden: los espines apuntan al azar y el material no está magnetizado. A temperatura baja gana el acuerdo: se forman grandes regiones alineadas y el material se magnetiza.

El modelo de Ising es la versión probabilística más simple de esta historia, y es el ejemplo clásico de campo aleatorio de Markov. La idea de "Markov" aquí no se refiere al tiempo, sino al espacio: si se conocen los cuatro vecinos de un sitio, el resto de la red no aporta información adicional sobre él. Las dependencias son locales, aunque produzcan correlaciones a gran distancia.

Esa estructura local tiene dos consecuencias prácticas. La probabilidad de toda la configuración se escribe como producto de factores de pares vecinos. Y se puede simular actualizando un sitio a la vez según sus vecinos, que es el muestreo de Gibbs. Los mismos modelos se usan para segmentar imágenes, donde los píxeles vecinos tienden a pertenecer al mismo objeto.

## Definición

:::definicion[Campo aleatorio de Markov]
Sea $G = (V, E)$ un grafo y $\{X_i\}_{i \in V}$ variables aleatorias en sus nodos. El campo es de Markov respecto a $G$ si, para todo $i$,
$$
P(X_i \mid \mathbf{X}_{-i}) = P(X_i \mid \mathbf{X}_{\partial i}),
$$
donde $\partial i$ son los vecinos de $i$. Si la densidad es positiva, esto equivale (teorema de Hammersley y Clifford) a que $P(\mathbf{x}) = \frac{1}{Z}\prod_{c} \psi_c(\mathbf{x}_c)$, un producto de potenciales sobre las cliques $c$ del grafo.
:::

:::definicion[Modelo de Ising]
En una retícula con espines $\sigma_i \in \{-1, +1\}$, temperatura $T$ ($\beta = 1/T$) y campo externo $h$,
$$
P(\boldsymbol{\sigma}) = \frac{1}{Z}\exp\Big(\beta\sum_{\langle i,j\rangle}\sigma_i\sigma_j + \beta h\sum_i\sigma_i\Big),
$$
y la ley condicional de cada espín es
$$
P(\sigma_i = +1 \mid \boldsymbol{\sigma}_{-i}) = \frac{1}{1 + e^{-2\beta(S_i + h)}}, \qquad S_i = \sum_{j \in \partial i}\sigma_j.
$$
:::

:::nota[Qué significa cada símbolo]
- $G = (V, E)$: grafo con nodos $V$ y aristas $E$.
- $X_i$: variable del nodo $i$; $\mathbf{X}_{-i}$: todas las demás.
- $\partial i$: vecinos de $i$; $\mathbf{X}_{\partial i}$: sus valores.
- $\psi_c$: potencial de la clique $c$; $Z$: constante de normalización.
- $\boldsymbol{\sigma}$: configuración de espines; $\sigma_i$: espín del sitio $i$.
- $\langle i, j\rangle$: pares de sitios vecinos.
- $T$: temperatura; $\beta = 1/T$: inverso de la temperatura.
- $h$: campo externo, que favorece un signo.
- $S_i$: suma de los espines vecinos de $i$.
:::

## Cómo usar la visualización

La retícula muestra los espines de una red de 64 por 64 con bordes periódicos, en dos colores. En cada barrido se propone cambiar cada espín según la regla de Metropolis o de Gibbs. A la derecha se grafican la magnetización $m$ y la energía por espín a lo largo de los barridos; las líneas punteadas marcan la magnetización de equilibrio de Onsager cuando $T < 2.269$.

Los controles fijan la temperatura, el campo externo y la dinámica.

Experimentos sugeridos:

- Cerca de la temperatura crítica, observa regiones alineadas de todos los tamaños que aparecen y desaparecen.
- Baja la temperatura a 1.8 y observa cómo crecen los dominios; según la semilla, la magnetización se aleja de 0 o la red se queda en franjas de ambos signos durante muchos barridos.
- Sube la temperatura a 4 y verifica que el patrón queda granulado con $m$ cercana a 0.

## Ejemplo

En una retícula a temperatura $T = 2.27$ ($\beta = 0.44$) y sin campo, un espín tiene tres vecinos hacia arriba y uno hacia abajo, así que $S_i = 2$.

1. Ley condicional: $P(\sigma_i = +1 \mid \text{vecinos}) = \frac{1}{1 + e^{-2 \cdot 0.44 \cdot 2}} = \frac{1}{1 + e^{-1.76}} = 0.853$.
2. Con Metropolis, si el espín está en $-1$, voltearlo cambia la energía en $\Delta E = 2\sigma_i S_i = 2(-1)(2) = -4$: se acepta siempre.
3. Si está en $+1$, voltearlo cambia la energía en $+4$ y se acepta con probabilidad $e^{-0.44 \cdot 4} = 0.17$.
4. A $T = 2$, por debajo de la crítica $T_c = 2/\log(1 + \sqrt{2}) = 2.269$, la magnetización de equilibrio es $(1 - \sinh(2/T)^{-4})^{1/8} = 0.911$.
5. A $T = 2.2$ ya baja a 0.785, y para $T \ge 2.269$ es 0: la transición de fase.

:::figura[El ejemplo a temperatura 2: desde todos los espines hacia arriba, la magnetización baja y se estabiliza cerca del valor de Onsager, 0.911.]{componente="IsingModel"}
```yaml
tamano: 64
temperatura: 2
campo: 0
dinamica: gibbs
inicial: arriba
barridos: 400
```
:::

## Propiedades

- **Hammersley y Clifford.** Con densidad positiva, la propiedad de Markov local equivale a una factorización en potenciales de cliques.
- **Muestreo de Gibbs.** Actualizar un sitio a la vez con su ley condicional deja invariante la distribución conjunta: es una cadena de Markov con estacionaria $P(\boldsymbol{\sigma})$.
- **Transición de fase.** En dos dimensiones y sin campo, la magnetización espontánea es positiva solo si $T < T_c = 2.269$.
- **Campo externo.** Con $h \ne 0$, la magnetización tiene el signo de $h$ a cualquier temperatura.
- **Correlación a distancia.** Aunque las interacciones son entre vecinos, la correlación entre sitios lejanos crece al acercarse a $T_c$.

:::figura[Propiedad de desorden a temperatura alta: una aleación binaria a temperatura 3.5 tiene los dos tipos de átomo mezclados al azar y magnetización cercana a 0.]{componente="IsingModel"}
```yaml
tamano: 64
temperatura: 3.5
campo: 0
dinamica: metropolis
inicial: aleatorio
barridos: 300
```
:::

:::figura[Propiedad de campo externo: con h = 0.3 a temperatura 3, por encima de la crítica, la magnetización es positiva aunque no hay orden espontáneo.]{componente="IsingModel"}
```yaml
tamano: 64
temperatura: 3
campo: 0.3
dinamica: gibbs
inicial: aleatorio
barridos: 300
```
:::

## Errores comunes

- **Confundir Markov local con independencia a distancia.** Dados los vecinos, un sitio no depende del resto; sin condicionar, sitios lejanos pueden estar muy correlacionados.
- **Suponer que la simulación ya está en equilibrio.** A temperatura baja, desde una configuración aleatoria se forman dominios que tardan muchísimos barridos en fusionarse; la magnetización observada puede estar lejos de la de equilibrio.
- **Intentar calcular $Z$ directamente.** La constante de normalización suma sobre $2^{n}$ configuraciones; por eso se usan métodos que solo requieren cocientes, como Metropolis y Gibbs.

:::figura[Error común: suponer equilibrio. A temperatura 1.5, partiendo de espines al azar, quedan dominios de ambos signos tras cientos de barridos y la magnetización sigue lejos de 0.986.]{componente="IsingModel"}
```yaml
tamano: 64
temperatura: 1.5
campo: 0
dinamica: metropolis
inicial: aleatorio
barridos: 400
semilla: 6
```
:::

## Conexiones

Traslada la [[propiedad-de-markov]] del tiempo a un grafo y es un caso de [[campos-aleatorios]] con valores discretos. Su simulación es una cadena de Markov cuya [[distribucion-estacionaria]] es la ley de Ising, con convergencia que se analiza con el [[tiempo-de-mezcla]]. El paso de Metropolis cumple el [[reversibilidad-y-balance-detallado|balance detallado]], y la ley condicional de cada espín es una [[funcion-sigmoide-y-funcion-softplus|función sigmoide]] de la suma de sus vecinos.

## Formulario

:::formula[Propiedad de Markov en un grafo]
$$
P(X_i \mid \mathbf{X}_{-i}) = P(X_i \mid \mathbf{X}_{\partial i})
$$

- $X_i$: variable del nodo $i$.
- $\mathbf{X}_{-i}$: todas las demás variables.
- $\partial i$: vecinos de $i$; $\mathbf{X}_{\partial i}$: sus variables.
:::

:::formula[Factorización de Hammersley y Clifford]
$$
P(\mathbf{x}) = \frac{1}{Z}\prod_c \psi_c(\mathbf{x}_c)
$$

- $\mathbf{x}$: configuración de todas las variables.
- $c$: clique del grafo; $\mathbf{x}_c$: valores en ella.
- $\psi_c$: potencial positivo de la clique.
- $Z$: constante de normalización.
:::

:::formula[Ley de Ising]
$$
P(\boldsymbol{\sigma}) = \frac{1}{Z}\exp\Big(\beta\sum_{\langle i,j\rangle}\sigma_i\sigma_j + \beta h\sum_i\sigma_i\Big)
$$

- $\boldsymbol{\sigma}$: configuración; $\sigma_i \in \{-1, +1\}$: espín del sitio $i$.
- $\langle i,j\rangle$: pares de sitios vecinos.
- $\beta = 1/T$: inverso de la temperatura $T$.
- $h$: campo externo.
- $Z$: constante de normalización.
:::

:::formula[Ley condicional de un espín]
$$
P(\sigma_i = +1 \mid \boldsymbol{\sigma}_{-i}) = \frac{1}{1 + e^{-2\beta(S_i + h)}}, \qquad S_i = \sum_{j \in \partial i}\sigma_j
$$

- $\sigma_i$: espín del sitio $i$; $\boldsymbol{\sigma}_{-i}$: los demás espines.
- $S_i$: suma de los espines vecinos.
- $\partial i$: vecinos de $i$; $\sigma_j$: espín del vecino $j$.
- $\beta$: inverso de la temperatura; $h$: campo externo.
:::

:::formula[Aceptación de Metropolis]
$$
P(\text{aceptar}) = \min\big(1, e^{-\beta\,\Delta E}\big), \qquad \Delta E = 2\sigma_i(S_i + h)
$$

- $\Delta E$: cambio de energía al voltear el espín $i$.
- $\sigma_i$: valor actual del espín.
- $S_i$: suma de los vecinos; $h$: campo externo.
- $\beta$: inverso de la temperatura.
:::

:::formula[Temperatura crítica y magnetización de Onsager]
$$
T_c = \frac{2}{\log(1 + \sqrt{2})} = 2.269, \qquad m(T) = \big(1 - \sinh(2/T)^{-4}\big)^{1/8},\ T < T_c
$$

- $T_c$: temperatura crítica.
- $T$: temperatura.
- $m(T)$: magnetización espontánea por espín.
- $\sinh$: seno hiperbólico; $\log$: logaritmo natural.
:::
