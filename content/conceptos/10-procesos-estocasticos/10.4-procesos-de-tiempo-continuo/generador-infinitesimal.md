---
id: generador-infinitesimal
titulo: Generador infinitesimal (matriz Q)
titulo_en: Infinitesimal generator (Q matrix)
alias:
  - matriz generadora
  - matriz de tasas
  - matriz Q
modulo: 10
submodulo: '10.4'
orden: 8
nivel: intermedio
prerrequisitos:
  - cadenas-de-markov-de-tiempo-continuo
etiquetas:
  - cadenas de Markov
  - tasas de transición
  - matriz generadora
  - relojes exponenciales
resumen: >
  Matriz Q con las tasas qᵢⱼ de pasar de i a j fuera de la diagonal y qᵢᵢ = -qᵢ en la diagonal, de modo
  que cada renglón suma 0. Es la derivada en t = 0 de P(t) y determina la cadena.
formula: '\mathbf{Q} = \mathbf{P}''(0), \qquad q_{ij} \ge 0\ (i \ne j), \quad q_{ii} = -\sum_{j \ne i} q_{ij}'
visualizacion:
  componente: ContinuousMarkovViz
  parametros:
    modo: relojes
    estados:
      - Disponible
      - En llamada
      - Descanso
    tasas:
      - [0, 2, 0.5]
      - [3, 0, 0]
      - [4, 0, 0]
    carreras: 1500
referencias:
  - clave: norris
  - clave: ross-procesos
publicado: true
---

## Intuición

Una agente de un centro de atención telefónica está disponible, en una llamada o en un breve descanso. Estando disponible, recibe llamadas a razón de 2 por hora y toma descansos a razón de 0.5 por hora. Las llamadas terminan a razón de 3 por hora y los descansos a razón de 4 por hora. Toda esa información cabe en una tabla de tasas.

Esa tabla es el generador infinitesimal. Fuera de la diagonal, cada entrada es la tasa de pasar de un estado a otro. En la diagonal va el negativo de la tasa total de salida, de modo que cada renglón suma cero. El signo negativo tiene sentido: es la velocidad a la que se pierde probabilidad de estar en ese estado.

Una lectura muy útil es la de los relojes en competencia. En cada estado hay un reloj exponencial por cada destino posible, con su tasa. El primero que suena decide a dónde se salta, y el tiempo que tarda en sonar es la permanencia. Así, la probabilidad de ir a cada destino es su tasa dividida entre la tasa total, y la permanencia es exponencial con la tasa total.

## Definición

:::definicion[Generador infinitesimal]
Para una cadena de tiempo continuo con funciones de transición $p_{ij}(t)$, el generador es la matriz $\mathbf{Q} = (q_{ij})$ con
$$
q_{ij} = \lim_{h \to 0} \frac{p_{ij}(h)}{h}\ (i \ne j), \qquad q_{ii} = \lim_{h \to 0} \frac{p_{ii}(h) - 1}{h} = -\sum_{j \ne i} q_{ij},
$$
es decir, $\mathbf{Q} = \mathbf{P}'(0)$. Sus entradas fuera de la diagonal son no negativas y cada renglón suma 0.
:::

Interpretación con relojes: en el estado $i$ corren relojes independientes $E_{ij} \sim \operatorname{Exp}(q_{ij})$. El tiempo de permanencia es $\min_j E_{ij} \sim \operatorname{Exp}(q_i)$ con $q_i = -q_{ii}$, y el destino es $j$ con probabilidad $q_{ij}/q_i$, independientemente del tiempo.

:::nota[Qué significa cada símbolo]
- $\mathbf{Q}$: generador o matriz de tasas.
- $q_{ij}$: tasa de transición de $i$ a $j$.
- $q_{ii}$: entrada diagonal, igual a menos la tasa total de salida.
- $q_i = -q_{ii}$: tasa total de salida de $i$.
- $p_{ij}(h)$: probabilidad de ir de $i$ a $j$ en un tiempo $h$.
- $\mathbf{P}'(0)$: derivada de la matriz de transición en $t = 0$.
- $E_{ij}$: reloj exponencial asociado al destino $j$.
:::

## Cómo usar la visualización

Desde el estado elegido se simulan muchas carreras de relojes: un reloj exponencial por destino, con su tasa. El panel izquierdo cuenta qué reloj gana y lo compara con $q_{ij}/q_i$; el derecho acumula el tiempo hasta el primer reloj y lo compara con la densidad $\operatorname{Exp}(q_i)$. La matriz $\mathbf{Q}$ aparece arriba.

El selector cambia el estado actual.

Experimentos sugeridos:

- Desde Disponible, verifica que la llamada gana 80 % de las carreras ($2/2.5$) y que la permanencia media es 0.4 horas.
- Cambia a En llamada y observa que solo hay un destino posible: la permanencia es $\operatorname{Exp}(3)$, con media 20 minutos.

## Ejemplo

La agente del centro de atención tiene el generador (Disponible, En llamada, Descanso), en tasas por hora:
$$
\mathbf{Q} = \begin{pmatrix} -2.5 & 2 & 0.5 \\ 3 & -3 & 0 \\ 4 & 0 & -4 \end{pmatrix}.
$$

1. Cada renglón suma 0: $-2.5 + 2 + 0.5 = 0$.
2. Estando disponible, la permanencia media es $1/2.5 = 0.4$ horas, 24 minutos.
3. La siguiente acción es una llamada con probabilidad $2/2.5 = 0.8$ y un descanso con $0.5/2.5 = 0.2$.
4. Para $h = 0.01$ horas (36 segundos), $p_{D,L}(h) \approx 2 \cdot 0.01 = 0.02$ y $p_{D,D}(h) \approx 1 - 2.5 \cdot 0.01 = 0.975$.
5. La estacionaria resuelve $\boldsymbol{\pi}\mathbf{Q} = \mathbf{0}$: $\pi_L = \tfrac{2}{3}\pi_D$, $\pi_{Des} = \tfrac{0.5}{4}\pi_D$, así que $\boldsymbol{\pi} = (0.558,\ 0.372,\ 0.070)$.

:::figura[El ejemplo del centro de atención: desde Disponible, la llamada gana 80 % de las carreras y la permanencia es exponencial con media 0.4 horas.]{componente="ContinuousMarkovViz"}
```yaml
modo: relojes
estados:
  - Disponible
  - En llamada
  - Descanso
tasas:
  - [0, 2, 0.5]
  - [3, 0, 0]
  - [4, 0, 0]
inicial: 0
carreras: 2000
```
:::

## Propiedades

- **Renglones que suman 0.** $\mathbf{Q}\mathbf{1} = \mathbf{0}$, la versión infinitesimal de que $\mathbf{P}(t)\mathbf{1} = \mathbf{1}$.
- **Exponencial de matriz.** $\mathbf{P}(t) = e^{t\mathbf{Q}} = \sum_{k \ge 0} \frac{t^k}{k!}\mathbf{Q}^k$.
- **Cadena de saltos.** $P_{ij} = q_{ij}/q_i$ para $i \ne j$ es la matriz de la cadena embebida.
- **Estacionaria.** $\boldsymbol{\pi}$ es estacionaria si y solo si $\boldsymbol{\pi}\mathbf{Q} = \mathbf{0}$.
- **Estados absorbentes.** Un renglón de ceros corresponde a un estado del que no se sale.

:::figura[Propiedad de la cadena de saltos: en un modelo de tres sucursales, desde Centro hay dos destinos, Norte con tasa 1 y Sur con tasa 3 (total 4), que se convierten en probabilidades 0.25 y 0.75 tras normalizar.]{componente="ContinuousMarkovViz"}
```yaml
modo: relojes
estados:
  - Norte
  - Centro
  - Sur
tasas:
  - [0, 2, 1]
  - [1, 0, 3]
  - [2, 2, 0]
inicial: 1
carreras: 2000
```
:::

## Errores comunes

- **Poner probabilidades en lugar de tasas.** Las entradas de $\mathbf{Q}$ no están acotadas por 1 y sus renglones suman 0, no 1.
- **Olvidar la diagonal negativa.** Sin $q_{ii} = -q_i$, $\mathbf{Q}$ no genera una familia de matrices estocásticas.
- **Confundir $\mathbf{Q}$ con $\mathbf{P}(1)$.** La matriz de transición a una unidad de tiempo es $e^{\mathbf{Q}}$, no $\mathbf{I} + \mathbf{Q}$, salvo como aproximación para tasas pequeñas.

:::figura[Error común: tasas mayores que 1. Con tasas de salida de 8 y 12 por hora, las permanencias son de pocos minutos aunque ninguna probabilidad supera 1.]{componente="ContinuousMarkovViz"}
```yaml
modo: relojes
estados:
  - Cola
  - Servicio
  - Salida
tasas:
  - [0, 8, 0]
  - [0, 0, 12]
  - [5, 0, 0]
inicial: 0
carreras: 1500
```
:::

## Conexiones

Codifica una [[cadenas-de-markov-de-tiempo-continuo|cadena de Markov de tiempo continuo]] y su diagonal está ligada a los [[tiempos-entre-llegadas-exponenciales]]. Su relación con $\mathbf{P}(t)$ usa la [[derivada-como-pendiente-y-razon-de-cambio|derivada]], y la exponencial de matriz se estudia con [[valores-y-vectores-propios]] y [[diagonalizacion]].

## Formulario

:::formula[Entradas del generador]
$$
q_{ij} = \lim_{h \to 0}\frac{p_{ij}(h)}{h}\ (i \ne j), \qquad q_{ii} = -\sum_{j \ne i} q_{ij}
$$

- $q_{ij}$: tasa de $i$ a $j$.
- $p_{ij}(h)$: probabilidad de transición de $i$ a $j$ en un tiempo $h$.
- $h$: intervalo de tiempo que tiende a 0.
- $q_{ii}$: entrada diagonal, menos la tasa total de salida de $i$.
:::

:::formula[Derivada en cero]
$$
\mathbf{Q} = \mathbf{P}'(0)
$$

- $\mathbf{Q}$: generador.
- $\mathbf{P}(t)$: matriz de transición en un tiempo $t$.
- $\mathbf{P}'(0)$: su derivada en $t = 0$.
:::

:::formula[Relojes en competencia]
$$
\min_j E_{ij} \sim \operatorname{Exp}(q_i), \qquad P\big(E_{ij} = \min_k E_{ik}\big) = \frac{q_{ij}}{q_i}
$$

- $E_{ij}$: reloj exponencial con tasa $q_{ij}$ hacia el destino $j$.
- $\min_j E_{ij}$: el primer reloj en sonar, que fija la permanencia.
- $k$: índice que recorre los destinos.
- $q_i$: tasa total de salida de $i$.
:::

:::formula[Exponencial de matriz]
$$
\mathbf{P}(t) = e^{t\mathbf{Q}} = \sum_{k=0}^{\infty}\frac{t^k}{k!}\mathbf{Q}^k
$$

- $\mathbf{P}(t)$: matriz de transición en un tiempo $t$.
- $t$: tiempo.
- $\mathbf{Q}^k$: potencia $k$ del generador, con $\mathbf{Q}^0 = \mathbf{I}$.
- $k!$: factorial de $k$.
:::
